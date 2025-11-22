const asyncHandler = (requesthandler) => {
   return (req, res, next) => {
      Promise.resolve(requesthandler(req, res, next)).catch((error) => {
         console.log(error);
         next(error); // Pass error to Express error handler
      });
   };
};

export default asyncHandler;