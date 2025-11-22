import asyncHandler from "../utils/asynchandler.js";
import jwt from "jsonwebtoken";
import ApiError from "../utils/ApiError.js";
import { User } from "../models/users.models.js";
import uploadoncloudinary from "../utils/cloudinary.js";
import ApiRespnse from "../utils/ApiResponse.js";

const genrateAccessandRefreshToken = async (userid) => {
  try {
    let user = await User.findById(userid);
    console.log(`this refrence coming form mongobd : ${user}`);
    let accessToken = user.generateAccessToken();
    let refreshToken = user.generateRefreshToken();
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
  } catch (error) {
    throw new ApiError(
      500,
      `Something went wrong while generating access and refresh Token`
    );
  }
};

const registerUser = asyncHandler(async (req, res) => {
  const { fullName, email, password,  } = req.body;
  console.log(req.body);

  if (
    [fullName, email, password].some((data) => data?.trim() === "")
  ) {
    throw new ApiError(401, "all fields are required");
  }

  let existeduser = await User.findOne({
    $or: [{ email }, { fullName }],
  });

  if (existeduser) {
    throw new ApiError(409, "User already exist");
  }
  


  const user = await User.create({
    fullName: fullName.toLowerCase(),
    password,
    email,
  });

  let Usercreated = await User.findById(user._id).select(
    "-password -refreshToken"
  );

  if (!Usercreated) {
    throw new ApiError(500, `internal server error`);
  }

  return res
    .status(201)
    .json(new ApiRespnse(200, Usercreated, "User register successfully"));
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!(email || password)) {
    throw new ApiError(400, `Credentials are required`);
  }

  // ✅ FIX: Changed from User.find() to User.findOne()
  // find() returns an array, findOne() returns a single document
  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(401, `Invalid email or password`);
  }

  // ✅ Now user.isPasswordCorrect() works because user is a document, not an array
  const isPasswordValid = await user.isPasswordCorrect(password);

  if (!isPasswordValid) {
    throw new ApiError(401, `Invalid email or password`);
  }

  const { refreshToken, accessToken } = await genrateAccessandRefreshToken(
    user._id
  );

  // ✅ FIX: Changed from User.findOne(user._id) to User.findById(user._id)
  // findOne() doesn't accept an _id directly, use findById()
  let loggedInUser = await User.findById(user._id).select(
    "-password -refreshToken"
  );

  const options = {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
      new ApiRespnse(
        200,
        {
          user: loggedInUser,
          refreshToken,
          accessToken,
        },
        "User loggedIn successfully"
      )
    );
});

const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        refreshToken: undefined,
      },
    },
    {
      new: true,
    }
  );

  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .clearCookie("accessToken", options) // ✅ FIX: clearcookie → clearCookie
    .clearCookie("refreshToken", options) // ✅ FIX: clearcookie → clearCookie
    .json(new ApiRespnse(200, {}, `User logout successfully`)); // ✅ FIX: ApiError → ApiRespnse
});
const refreshAccessToken = asyncHandler(async (req, res) => {
  // Step 1: Extract the incoming refresh token from cookies or request body
  // First checks cookies, then falls back to request body
  const inComingRefreshToken =
    req.cookies.refreshAccessToken || req.body.refreshAccessToken;

  // Step 2: Validate that a refresh token was provided
  // If no token exists, user is unauthorized
  if (!inComingRefreshToken) {
    throw new ApiError(401, `Unauthorized request`);
  }

  try {
    // Step 3: Verify the refresh token using JWT
    // Decodes the token using the REFRESH_TOKEN_SECRET from environment variables
    // If token is invalid or expired, jwt.verify() will throw an error
    const decodedToken = jwt.verify(
      inComingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
    );

    // Step 4: Fetch the user from database using the user ID from the decoded token
    // The decoded token contains _id that was embedded when token was created
    const user = await User.findById(decodedToken?._id);
    console.log(
      `This is instanse which deliberately console to see the instace of user comming from database ${user}`
    );
    // Step 5: Check if user exists in database
    // If user doesn't exist, the token is invalid/revoked
    if (!user) {
      throw new ApiError(401, `invalid refresh Token`);
    }

    // Step 6: Verify token hasn't been used or rotated
    // Compare the incoming token with the stored token in database
    // If they don't match, the token has been replaced with a new one
    // (token rotation security measure to prevent replay attacks)
    if (inComingRefreshToken !== user?.refreshToken) {
      throw new ApiError(401, `Refresh token is expired or used`);
    }

    // Step 7: Set cookie options for security
    // httpOnly: prevents JavaScript from accessing the cookie (XSS protection)
    // secure: cookie only sent over HTTPS (MITM protection)
    const options = {
      httpOnly: true,
      secure: true,
    };

    // Step 8: Generate new access token and refresh token
    // This function creates fresh JWT tokens with updated expiry times
    const { accessToken, newrefreshToken } = await genrateAccessandRefreshToken(
      user._id
    );

    // Step 9: Send response with new tokens
    // ⚠️ BUGS FOUND BELOW:
    // 1. .cookie() is being called incorrectly - should use .cookie(name, value, options)
    // 2. Using ApiError instead of ApiRespnse for success response
    return res
      .status(200)
      .cookie("AccessToken", accessToken, options) // ✅ FIXED: proper cookie syntax
      .cookie("RefreshToken", newrefreshToken, options) // ✅ FIXED: proper cookie syntax
      .json(
        // ✅ FIXED: Changed ApiError to ApiRespnse for success response
        new ApiRespnse(
          200,
          { accessToken, refreshToken: newrefreshToken },
          `Access Token refreshed successfully`
        )
      );
  } catch (error) {
    // Step 10: Handle any errors that occur during token verification or refresh
    // Re-throw as ApiError with appropriate status code
    throw new ApiError(401, error?.message || `invalid refresh token`);
  }
});
const ChangedCurrentPassword = asyncHandler(async (req, res) => {
  const { oldPassword, NewPassword } = req.body;
  const user = await User.findById(req.user?._id);

  const isPasswordCorrect = await user.isPasswordCorrect(oldPassword)
  if(!isPasswordCorrect){
   throw new ApiError(400,`invalid password`)
  }
  user.password = NewPassword,
  await user.save({validateBeforeSave:false})
  return res
  .status(200)
  .json(new ApiRespnse(200,{}, `Password changed successfully`))
});
const GetcurrentUser = asyncHandler(async (req,res)=>{
   return res
   .status(200)
   .json(200,req.user,"current user fatched successfully")

})
const updateduserAvatar = asyncHandler(async(req,res)=>{
   const avatarlocalPath=req.file?.path
   if(!avatarlocalPath){
      throw new ApiError(400,`avatar file is missing `)
       let avatar= await uploadoncloudinary(avatarlocalPath)
   }
   if(!avatar.url){
      
      throw new ApiError(400,`error while uploading avatar  `)
   }
     await User.findByIdAndUpdate(req.user?._id,
      {
         $set:{
            avatar:avatar.url
         }
      },
      {new :true}
     ).select("-password -refreshToken")
})

export { 
   registerUser, 
   loginUser, 
   logoutUser, 
   refreshAccessToken,
   ChangedCurrentPassword,
   GetcurrentUser,
   updateduserAvatar,
 };
