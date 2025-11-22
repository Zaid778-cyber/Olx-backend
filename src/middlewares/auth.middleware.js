import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asynchandler.js";
import jwt from "jsonwebtoken";
import { User } from "../models/users.models.js";

// MIDDLEWARE FUNCTION: Verifies JWT token and authenticates user
// This middleware checks if the user has a valid JWT token before allowing access to protected routes
export const verifyJwt = asyncHandler(async (req, _, next) => {
  try {
    // STEP 1: Get the JWT token from two possible sources
    // - From cookies: req.cookies?.accessToken
    // - From Authorization header: req.header("Authorization")
    // If Authorization header exists, remove "bearer " prefix to get just the token
    const Token =
      req.cookies?.accessToken ||
      req.header("Authorization")?.replace("Bearer ", "");

    // STEP 2: Check if token exists
    // If no token found in cookies or headers, throw 401 Unauthorized error
    if (!Token) {
      throw new ApiError(401, "Unauthorized request");
    }

    // STEP 3: Decode and verify the JWT token
    // jwt.verify() validates the token signature using the secret key
    // If valid, it returns the decoded payload (contains _id, email, etc.)
    // If invalid or expired, it throws an error
    const decodedToken = jwt.verify(Token, process.env.ACCESS_TOKEN_SECRET);

    // STEP 4: Find the user in database using the decoded token's _id
    // .select("-password -refreshToken") means: retrieve all fields EXCEPT password and refreshToken
    // This prevents sensitive data from being exposed
    const user = await User.findById(decodedToken?._id).select(
      "-password -refreshToken"
    );

    // STEP 5: Verify user exists in database
    // If user not found (token is for deleted user), throw error
    if (!user) {
      throw new ApiError(401, "Invalid Access Token");
    }

    // STEP 6: Attach user object to request for use in next middleware/route handler
    // Now other routes can access the authenticated user via req.user
    req.user = user;

    // STEP 7: Call next() to proceed to the next middleware or route handler
    next();
  } catch (error) {
    // ERROR HANDLING: If any error occurs, throw 401 Unauthorized
    // error?.message contains the specific error message (expired token, invalid signature, etc.)
    throw new ApiError(401, error?.message || "Invalid Access Token");
  }
});