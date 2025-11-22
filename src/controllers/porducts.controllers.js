import ApiError from "../utils/ApiError";
import asyncHandler from "../utils/asynchandler";
import { Product } from "../models/Product.models";





let products = asyncHandler(async (req,res)=>{
    const {Name ,Price , description}     = req.body

    if([Name,Price,description].some(data =>data?.trim()==="")){
      throw new ApiError(400,`All field are required `)
    }
    const PictureLocalPath = req.files?.Picture[0]?.path;
    
    if (!PictureLocalPath) {
        throw new ApiError(400, "Avatar file is required")
    }
    const Picture = await uploadOnCloudinary(PictureLocalPath)
    
    if (!avatar) {
        throw new ApiError(400, "Avatar file is required")
    }

    // Step 5: Create new product object
  const newProduct = await Product.create({
    Name: Name.toLowerCase(),
    Price,
    Picture,
    description,
    Picture: Picture.url,
    
  });
  return res.status(201).json(
   new ApiResponse(
     201,
     newProduct,
     "Product created successfully"
   ))


})

export {Product}