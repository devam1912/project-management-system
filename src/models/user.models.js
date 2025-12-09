import mongoose, { Schema } from "mongoose";
import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken"; // jwt import (required)


// defining schema here
const userSchema = new Schema(
    {
        avatar: {
            type: {
                url: String,
                localPath: String,
            },
            default: {
                url: `https://placehold.co/150x150`,
                localPath: ""
            }
        },

        username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        fullName: {
            type: String,
            trim: true,
        },

        password: {
            type: String,
            required: [true, "Password is required"]
        },

        isEmailVerified: {
            type: Boolean,
            default: false
        },

        refreshToken: {
            type: String,
        },

        forgotPasswordToken: {
            type: String
        },

        forgotPasswordExpiry: {
            type: Date
        },

        emailVerificationToken: {
            type: String
        },

        emailVerificationExpiry: {
            type: Date
        }
    },
    {
        timestamps: true, // createdAt and updatedAt
    },
);


// middleware → runs before saving user document
userSchema.pre("save", async function () {

    // if password is not modified, do nothing
    if (!this.isModified("password")) return;

    // hashing the password
    this.password = await bcrypt.hash(this.password, 10);
});


// method to check whether password is correct
userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
};


// method to generate access token
userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        {
            _id: this._id,
            email: this.email,
            username: this.username
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    );
};


// method to generate refresh token
userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        {
            _id: this._id,
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    );
};


// method to generate temporary email verification token
userSchema.methods.generateTemperoryToken = function () {

    // generating random token (not hashed)
    const unHashedToken = crypto.randomBytes(20).toString("hex");

    // hashing token to store in DB
    const hashedToken = crypto
        .createHash("sha256")
        .update(unHashedToken)
        .digest("hex");

    // expiry time → 20 minutes
    const tokenExpiry = Date.now() + (20 * 60 * 1000);

    return { unHashedToken, hashedToken, tokenExpiry };
};


// exporting user model
export const User = mongoose.model("User", userSchema);
