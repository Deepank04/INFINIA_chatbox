const express = require('express');
const route = express.Router();
const messagemodel = require('../models/message');
const usermodel = require('../models/user');
const message = require('../models/message');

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

// route.post("/chat-message/:id",isLogged, async (req,res)=>{

    
//     let { message} = req.body;
//     const myId = req.session.userid;
//     const otherId = req.params.id;

//     if(!myId){
//         return res.send("session is expires");
//     }
    
//     let msg = await messagemodel.create({
//         sender:myId,
//         receiver:otherId,
//         message:message
//     });
    

//     res.redirect(`/message/chat/${otherId}`);
// });

module.exports = route;





