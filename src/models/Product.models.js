import mongoose from "mongoose";

const producSchema = new mongoose.Schema(
  {
    Name: {
      type: String,
      trim: true,
    },
    Price: {
      type: Number,
      default: 0,
    },
    Piture: {
      type: String, //cloudinary String
    },
    desription: {
      type: String,
    },
  },
  { timestamps: true }
);

export const Product = mongoose.model("Product", producSchema);
