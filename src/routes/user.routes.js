import { Router } from "express";
import { upload } from "../middlewares/multer.middleware.js";
import { loginUser, logoutUser, refreshAccessToken, registerUser } from "../controllers/user.controllers.js";
import { verifyJwt } from "../middlewares/auth.middleware.js";
import { Product } from "../models/Product.models.js";

const router = Router();

// CHANGED: Added "/" before "logout" - it was missing
// CHANGED: Added comments to clarify each route

// Register route - POST /api/v1/users/register
// Accepts: form-data with userName, email, password, fullName, avatar, coverImage
router.route("/register").post( registerUser);

// Login route - POST /api/v1/users/login
// Accepts: JSON with email and password
router.route("/login").post(loginUser);

// Logout route - POST /api/v1/users/logout
// CHANGED: Added "/" before "logout"
// Requires: Valid JWT token in cookies or Authorization header
router.route("/logout").post(verifyJwt, logoutUser);

// Get current user - GET /api/v1/users/me
// Requires: Valid JWT token (protected route)
router.route("/refresh-token").post(refreshAccessToken)
router.route("/Product").post(
   upload.fields([
      {
          name: "Picture",
          maxCount: 1
      }, 
     
  ]),
   Product)


export { router };
