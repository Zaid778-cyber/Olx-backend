import ConnectDb from "./config/index.js";
import "dotenv/config";
import app from "./app.js";



ConnectDb()
.then(()=>{
   app.listen(process.env.PORT,()=>{
      console.log(`Server is running successfully on Port number :${process.env.PORT}`)
   })
   
})
.catch((error)=>{
   console.log(`server connection error :${error}`)

})