const express = require('express');
const route = express.Router();
const usermodel = require('../models/user');

const bcrypt = require('bcrypt');
const cookieparser = require('cookie-parser');
const jwt = require('jsonwebtoken');

const isLogged = require('../controller/middleware');

route.get('/profile',isLogged ,async (req,res)=>{
  let user = await usermodel.findById(req.session.userid);
  if(!user){
    return res.send("user not found");
  } 
  
    res.render("indexpages/home",{user});
});



const Message = require("../models/message");

route.get("/chats",isLogged, async (req, res) => {

  let user = await usermodel.findById(req.session.userid);

  if(!user){
    res.send("user is missing");
  }
    const messages = await Message.find({
        $or: [
            { sender: user.id },
            { receiver: user.id }
        ]
    })
    .populate("sender", "username profilePic online")
    .populate("receiver", "username profilePic online")
    .sort({ createdAt: -1 });

    if(!messages){
      res.send("messages is missing");
    }

    const chatList = [];
    const added = new Set();
for (const msg of messages) {

    // Find the other person in the conversation
    const otherUser =
        msg.sender._id.toString() === user._id.toString()
            ? msg.receiver
            : msg.sender;

    // Skip if already added
    if (added.has(otherUser._id.toString())) {
        continue;
    }

    added.add(otherUser._id.toString());

const unreadCount = await Message.countDocuments({
    sender: otherUser._id,
    receiver: user._id,
    seen: false
});

chatList.push({
    user: otherUser,
    lastMessage: msg.message,
    time: msg.createdAt,
    unreadCount
});

}


    res.render("indexpages/chats", {
        user:user,
        chatList
    });

});



module.exports = route;