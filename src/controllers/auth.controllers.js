// Importing required modules and utilities
import { User } from "../models/user.models.js";
import { ApiResponse } from "../utils/api-response.js";
import { asyncHandler } from "../utils/async-handler.js";
import { ApiError } from "../utils/api-error.js";
import { emailVerificationMailgenContent, forgotPasswordMailgenContent, sendEmail } from "../utils/mail.js";
import jwt from "jsonwebtoken" 

/**
 * Generates access and refresh tokens for a user.
 * Also stores refreshToken in the database.
 */
const generateAccessAndRefreshToken = async (userId) => {
    try {
        // Fetch user by ID
        const user = await User.findById(userId);

        // Generate new JWT tokens
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        // Save refresh token in database
        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });

        // Return both tokens
        return { accessToken, refreshToken };

    } catch (error) {
        // If something goes wrong, throw an API error
        throw new ApiError(
            500,
            "Something went wrong while generating tokens"
        );
    }
};



/**
 * Registers a new user and sends email verification link.
 */
const registerUser = asyncHandler(async (req, res) => {

    // Extract required fields from request body
    const { email, username, password, role } = req.body;

    // Check if a user already exists with same email or username
    const existedUser = await User.findOne({
        $or: [{ username }, { email }],
    });

    // If user exists, block registration
    if (existedUser) {
        throw new ApiError(
            409,
            "User with Email or Username already exists!"
        );
    }

    // Create a new user entry in database
    const user = await User.create({
        email,
        password,
        username,
        isEmailVerified: false, // default: not verified yet
    });

    // Generate temporary email verification token (not JWT)
    const { unHashedToken, hashedToken, tokenExpiry } =
        user.generateTemperoryToken();

    // Save hashed verification token into DB
    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;

    // Save user without validation checks (allowed)
    await user.save({ validateBeforeSave: false });

    // Send verification email using Mailgen + Nodemailer
    await sendEmail({
        email: user.email,
        subject: "Please verify your email",

        // Email template content
        mailgenContent: emailVerificationMailgenContent(
            user.username,
            `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unHashedToken}`
        ),
    });

    // Fetch the user again, but remove sensitive fields before sending response
    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificationExpiry"
    );

    // If somehow the user record is not found
    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while registering user");
    }

    // Send response back to client
    return res.status(201).json(
        new ApiResponse(
            200,
            { user: createdUser },
            "User registered successfully. Verification email sent."
        )
    );
});


const login  =  asyncHandler(async(req,res)=>{
      const {email, password, username}=req.body
      if(!email){
        throw new ApiError(400, "E-mail is required")
      }

      const user = await User.findOne({email});
      if(!user){
         throw new ApiError(400, "User does not exists")
      }
      const ispasswordValid = await user.isPasswordCorrect(password);
      if(!ispasswordValid){
         throw new ApiError(400, "Invalid credentials")
      }
      const {accessToken,refreshToken}= await generateAccessAndRefreshToken(user._id)

   const loggedInUser = await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificationExpiry"
    );
    const options ={
        httpOnly:true,
        secure:true
    }
    res.status(200)
    .cookie("accessToken", accessToken,options)
    .cookie("refreshToken", refreshToken,options)
    .json(
        new ApiResponse(
            200,
            {
                user:loggedInUser,
                accessToken,
                refreshToken
            },
            "User logged in successfully"
        )
    )

})

const logout  = asyncHandler(async(req,res)=>{
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set:{
                refreshToken:""
            }
        },
        {
        new:true
        },
    );
    const options  = {
        httpOnly:true,
        secure:true
    }
    return  res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(
        new ApiResponse(200, {}, "User logged out")
    )
})


const getCurrentUser  = asyncHandler(async(req,res)=>{
    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            req.user,
            "Current user fetched successfully"
        )
    )
})
 const verifyEmail  = asyncHandler(async(req,res)=>{
    const {verificationToken}=req.params
    if(!verificationToken){
        throw new ApiError(400, "Email verification token is missing")
    }

    let hashedToken = crypto
    .createHash("sha256")
    .update(verificationToken)
    .digest("hex")

   const user = await User.findOne({
        emailVerificationToken:hashedToken,
        emailVerificationExpiry:{
            $gt:Date.now()
        }
    })
    if(!user){
        throw ApiError(400, "Token is invalid or expired");
    }

    user.emailVerificationToken=undefined
    user.emailVerificationExpiry=undefined
    user.isEmailVerified = true
    await user.save({validateBeforeSave: false})

    return res
    .status(200)
    .json(
            new ApiResponse(
                200,
                {
                    isEmailVerified:true
                },
                "Email is verified",
            ),
    )
 })

const resendEmailVerification  = asyncHandler(async(req,res)=>{
  const user = await User.findById(req.user?._id)
  if(!user){
    throw new ApiError(404,"User does not exist")
  }
  if(user.isEmailVerified){
    throw new ApiError(409,"Email is already verified")
  }

  
    // Generate temporary email verification token (not JWT)
    const { unHashedToken, hashedToken, tokenExpiry } =
        user.generateTemperoryToken();

    // Save hashed verification token into DB
    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;

    // Save user without validation checks (allowed)
    await user.save({ validateBeforeSave: false });

    // Send verification email using Mailgen + Nodemailer
    await sendEmail({
        email: user.email,
        subject: "Please verify your email",

        // Email template content
        mailgenContent: emailVerificationMailgenContent(
            user.username,
            `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unHashedToken}`
        ),
    });
    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {},
            "Mail has been sent to your email Id"
        )
    )
})
    
    
const refreshAccessToken  = asyncHandler(async(req,res)=>{
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken
    if(!incomingRefreshToken){
        throw new ApiError(
            401,
            "Unauthorized access"
        )
    }
    try {
        const decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET)
        const user = await User.findById(decodedToken?._id)
        if(!user)
        {
            throw new ApiError(401, "Invalid refresh token")
        }
        if(incomingRefreshToken !== user?.refreshToken)
        {
             throw new ApiError(401, "Refresh token is expired")
        }
        const options = {
            httpOnly:true,
            secure:true
        }

        const{accessToken, refreshToken: newRefreshToken}= await generateAccessAndRefreshToken(user._id)
        user.refreshToken = newRefreshToken;
        await user.save()
        return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", newRefreshToken, options)
        .json(
            new ApiResponse(
                200,
                {accessToken,refreshToken: newRefreshToken},
                "Access token refreshed"
            )
        )
    } catch (error) {
         throw new ApiError(401, "Invalid refresh token")
    }
})



const forgotPasswordRequest  = asyncHandler(async(req,res)=>{
 const {email} = req.body
 const user = await User.findOne({email})
 if(!user){
    throw new ApiError(404,"User does not exists", [])
 }
   const{unHashedToken, hashedToken, tokenExpiry}= user.generateTemperoryToken()

   user.forgotPasswordToken = hashedToken
   user.forgotPasswordExpiry = tokenExpiry
   await user.save({validateBeforeSave: false})

   await sendEmail({
        email: user.email,
        subject: "Password reset request",

        // Email template content
        mailgenContent: forgotPasswordMailgenContent(
            user.username,
            `${process.env.FORGOT_PASSWORD_REDIRECT_URL}/${unHashedToken}`
        ),
    })
    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {},
            "Password reset mail has been sent on your mail id"
        )
    )
})   
const resetForgotPassword  = asyncHandler(async(req,res)=>{
    const {resetToken} = req.params
    const{newPassword} = req.body
    let hashedToken = crypto
     .createHash("sha256")
     .update(resetToken)
     .digest("hex")

     const user = await User.findOne({
        forgotPasswordToken:hashedToken,
        forgotPasswordExpiry:{$gt: Date.now()}
     })     
     if(!user){
        throw new ApiError(489, "Token is invalid or expired")
     }
     user.forgotPasswordExpiry = undefined
     user.forgotPasswordToken=undefined

     user.password = newPassword
     await user.save({validateBeforeSave:false})

     return res
     .status(200)
     .json(
        new ApiResponse(
            200,
            {},
            "Password reset successfully"
        )
     )
})     
const changeCurrentPassword  = asyncHandler(async(req,res)=>{
const {oldPassword, newPassword} = req.body
 const user = await  User.findById(req.user?._id)
 const isPasswordValid = await user.isPasswordCorrect(oldPassword)
 if(!isPasswordValid){
    throw new ApiError(400, "Invalid old password")
 }
 user.password = newPassword
 await user.save({validateBeforeSave: false})
 return res
 .status(200)
 .json(
    new ApiResponse(
        200,
        {},
        "Password changed successfully"
    )
 )

})      

// Export controller
export { registerUser, login, logout, getCurrentUser, verifyEmail, resendEmailVerification, refreshAccessToken, forgotPasswordRequest, changeCurrentPassword, resetForgotPassword};
