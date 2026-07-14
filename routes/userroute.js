const express = require('express');
const route = express.Router();

const usermodel = require('../models/user');
const statusmodel = require('../models/status');

const bcrypt = require('bcrypt');
const cookieparser = require('cookie-parser');
const jwt = require('jsonwebtoken');

const isLogged = require('../controller/middleware');



route.get('/register',(req,res)=>{
  res.render("loginpages/register");
})


route.post('/register',async (req,res)=>{

  let {username,fullname ,age , email ,password,phone} = req.body;

  if(!password){
    req.flash("error","password is missing");
    return res.redirect("/user/register");
  }

  const salt = await bcrypt.genSalt(12);
  const hash = await bcrypt.hash(password,salt);

  let user = await usermodel.create({
    username,
    fullname,
    age,
    email,
    password:hash,
    phone
  });

  let token = jwt.sign({email:email},process.env.SECRET_KEY);
  res.cookie("token",token);

  req.flash("success","Account Created successfully");

  res.redirect("/message/dashboard");
});



route.get('/',(req,res)=>{
  res.render("loginpages/login");
})

route.post('/login',async (req,res)=>{
    let {email , password} = req.body;


let user = await usermodel.findOne({email:email});
       
if (!user) {
    req.flash("error","Invalid user");
    return res.redirect("/message/dashboard");
}
   
    const ismatch = await bcrypt.compare(password,user.password);
    if(!ismatch){
     req.flash("error","Invalid Password");
    return res.redirect("/message/dashboard");
    }
 
  
    let token = jwt.sign({email:email},process.env.SECRET_KEY, {expiresIn: "30d"});

    res.cookie("token",token);

req.session.userid = user.id;

req.session.save(err => {

    if (err) {
        console.log(err);
        return res.send("Session Error");
    }



  
  req.flash("success","Login successfully");
  res.redirect("/message/dashboard");
});

});

route.get("/logout", (req, res) => {
    delete req.session.userid;

    res.clearCookie("token");

    req.flash("success", "Logout Successfully");

        res.redirect("/message/dashboard");
});


route.get("/search-user",isLogged, async (req, res) => {

    try {

        const keyword = req.query.search;

        const users = await usermodel.find({
            username: {
                $regex: keyword,
                $options: "i"
            }
        }).select("username fullname profilePic");

        res.json(users);

    } catch (err) {
        console.log(err);
        res.status(500).send("Server Error");
    }

});

route.get('/profilepic/:id',isLogged,async (req,res)=>{
    let user = await usermodel.findById(req.params.id);

    res.render("indexpages/profilepic",{user});
});



const upload = require("../config/multer");
const session = require('express-session');

route.post("/profilepic/upload/:id",isLogged,upload.single("profilePic"),async (req, res) => {

        if (!req.file) {
            return res.send("Please select an image.");
        }

        const base64 = req.file.buffer.toString("base64");

        await usermodel.findByIdAndUpdate(req.params.id, {
            profilePic: base64,
            imageType: req.file.mimetype
        });

       res.redirect(`/user/profilepic/${req.params.id}`);
    }
);






module.exports = route;





