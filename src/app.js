import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
const app = express();

// app.use->middlleware 
// for configuration



// If request is JSON, Express will parse it.
// If not JSON, Express will simply ignore the body — but still accept the request
app.use(express.json({limit: "16kb"}))
    
// Lets Express read form inputs
// Converts them into normal JavaScript values    
app.use(express.urlencoded({extended:true, limit: "16kb"}))

// Serves static files like images, CSS, and JS from the public folder
// Makes everything in the public folder directly accessible in the browser
app.use(express.static("public"))
app.use(cookieParser());


//cors config
app.use(cors({
    origin:process.env.CORS_ORIGIN?.split(",") || "http://localhost:5173",
    credentials:true,
    methods:["GET","POST","PUT","PATCH","DELETE","OPTIONS"],
    allowedHeaders:["Authorization","Content-Type"]
}))


// import the routes
import healthCheckRouter from "./routes/healthcheck.routes.js";
import authRouter from "./routes/auth.routes.js"

app.use("/api/vi/healthcheck",healthCheckRouter);
app.use("/api/vi/auth",authRouter);


app.get("/",(req,res)=>{
    res.send("Welcome to the Hubbbbbbbbbbbbbbbbbbbb");
});


export default app;
