import { Router } from "express";
import { registerUser, login, logout, verifyEmail, refreshAccessToken, forgotPasswordRequest, resetForgotPassword, getCurrentUser, changeCurrentPassword, resendEmailVerification } from "../controllers/auth.controllers.js";
import { validate } from "../middlewares/validator.middleware.js";
import { userChangeCurrentPasswordValiator, userForgotPasswordValidator, userLoginValidator, userRegisterValidator, userResetForgotPasswordValidator } from "../validators/index.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post(
  "/register",
  userRegisterValidator(),
  validate,
  registerUser
);

router.post(
  "/login",
  userLoginValidator(),
  validate,
  login
);


router.get(
  "/verify-email/:verificationToken",
  verifyEmail
);

router.post(
  "/refresh-token",
  refreshAccessToken
);

router.post(
  "/forgot-password",
  userForgotPasswordValidator(),
  validate,
  forgotPasswordRequest
);


router.post(
  "/reset-password/:resetToken",
  userResetForgotPasswordValidator(),
  validate,
  resetForgotPassword
);



//secure routes

router.post(
  "/logout",
  verifyJWT,
  logout
);


router.post(
  "/current-user",
  verifyJWT,
  getCurrentUser
);


  router.post(
  "/change-password",
  verifyJWT,
  userChangeCurrentPasswordValiator(),
  validate,
  changeCurrentPassword
);


router.post(
  "/resend-email-verification",
  verifyJWT,
  resendEmailVerification
);





export default router;
