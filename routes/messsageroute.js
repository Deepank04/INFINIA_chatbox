const express = require('express');
const route = express.Router();
const messagemodel = require('../models/message');
const usermodel = require('../models/user');
const statusmodel = require('../models/status');

const isLogged = require('../controller/middleware');

route.get("/chat/:id",isLogged, async (req, res) => {

    const myId = req.session.userid;
    const otherId = req.params.id;


        await messagemodel.updateMany(
        {
            sender: otherId,
            receiver: myId,
            seen: false
        },
        {
            $set: { seen: true }
        }
    );
    const messages = await messagemodel.find({
        $or: [
            { sender: myId, receiver: otherId },
            { sender: otherId, receiver: myId }
        ]
    }).sort({ createdAt: 1 });

    const otherUser = await usermodel.findById(otherId);
    if(!messages){
      return res.send("message is missing");
    }
    

    res.render("indexpages/chat-messages", {
        messages,
        myId,
        otherUser
    });

});



route.get('/',isLogged ,(req,res)=>{
    res.send("kkkbkhhkagg");
})


route.get("/dashboard" ,isLogged ,  async (req, res) => {

    try{
let user = await usermodel.findById(req.session.userid);

  if(!user){
    res.send("user is missing");
  }
         const statuses = await statusmodel.find()
          .populate("user")
          .sort({createdAt:-1});
  

    if(!statuses){
        return res.send("status is missing");
    }

    const messages = await messagemodel.find({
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

const unreadCount = await messagemodel.countDocuments({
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

    res.render("dashboard", {
        user,
        chatList,
        statuses
    });

}
catch(err){
    console.log(err);
}

});

module.exports = route;





