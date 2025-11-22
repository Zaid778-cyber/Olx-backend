import mongoose from "mongoose";

let ConnectDb = async () => {
  try {
    let mongodb_connection_string = await mongoose.connect(
      `${process.env.MANGODB_STRING}/${process.env.DB_NAME}`
    );
    console.log(
      mongodb_connection_string.connection.host +
        ": database connected successfully"
    );
  } catch (error) {
    console.log(`db is not connected properly`);
    process.exit(1);
  }
};

export default ConnectDb;
