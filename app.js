const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;
const path = require('path');

app.set("view engine","ejs");
app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use(express.static(path.join(__dirname,'public')));


const session = require("express-session");

const dotenv = require('dotenv');
dotenv.config();
const usermodel = require('./models/user');
const messagemodel = require('./models/message');
const cookieparser = require('cookie-parser');
app.use(cookieparser());



const MongoStore = require("connect-mongo").default;


//for session use for different states and cookies 
app.set("trust proxy", 1);

app.use(session({
    secret:process.env.SESSION_KEY,
    resave: false,
    saveUninitialized: false,
        store: MongoStore.create({
        mongoUrl: process.env.MONGODB,
        ttl: 30 * 24 * 60 * 60 // 30 days (in seconds)
    }),
        cookie: {
          maxAge: 1000 * 60 * 60 * 24 * 30,// 30 day
        httpOnly: true,
        secure: process.env.NODE_ENV === "production"
    }

}));



const flash = require('connect-flash');

app.use(flash());

app.use((req,res,next)=>{

    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");

    next();

});


app.get("/", (req, res) => {
    res.redirect("/user");
});


const userroute = require('./routes/userroute');
const messageroute = require('./routes/messsageroute');
const indexroute = require('./routes/indexroute');
const statusroute = require('./routes/status');

app.use("/status",statusroute);
app.use("/index",indexroute);
app.use("/user",userroute);
app.use('/message',messageroute);


//////////////////////////// SOCKET HERE/////////////////////////
const http = require("http");
const server = http.createServer(app);

const { Server } = require("socket.io");
const io = new Server(server);
app.set("io", io);
const onlineUsers = new Map();




io.on("connection", (socket) => {


    // ===============================
    // JOIN USER ROOM
    // ===============================

    socket.on("join", async (userId) => {
       
        socket.userId = userId;

        socket.join(userId);

        onlineUsers.set(userId, socket.id);


        await usermodel.findByIdAndUpdate(userId,{
            online:true
        });


        io.emit("user-online", userId);




    });



    // ===============================
    // SEND MESSAGE
    // ===============================

socket.on("send-message", async (data) => {



    try {


        const msg = await messagemodel.create({
            sender: data.sender,
            receiver: data.receiver,
            message: data.message
        });



        io.to(data.receiver).emit("receive-message", msg);
   

        io.to(data.sender).emit("receive-message", msg);
 

    } catch (err) {
        console.error("SEND ERROR:", err);
    }

});




    // ===============================
    // MESSAGE DELIVERED ✓
    // ===============================


    socket.on("message-delivered", async(messageId)=>{


        const msg = await messagemodel.findById(messageId);


        if(!msg) return;


        if(msg.delivered) return;



        msg.delivered = true;

        await msg.save();



        // notify sender only

        io.to(msg.sender.toString())
        .emit(
            "message-delivered",
            messageId
        );


    });





    // ===============================
    // MESSAGE SEEN ✓✓
    // ===============================


    socket.on("message-seen", async(messageId)=>{


        const msg = await messagemodel.findById(messageId);


        if(!msg) return;


        if(msg.seen) return;



        msg.seen = true;

        await msg.save();



        // sender gets blue tick

        io.to(msg.sender.toString())
        .emit(
            "message-seen",
            messageId
        );


    });





    // ===============================
    // OPEN CHAT MARK ALL SEEN
    // ===============================


    socket.on("mark-chat-seen", async({sender,receiver})=>{


        const messages = await messagemodel.find({

            sender:sender,

            receiver:receiver,

            seen:false

        });



        for(const msg of messages){


            msg.seen = true;

            await msg.save();



            io.to(msg.sender.toString())
            .emit(
                "message-seen",
                msg._id
            );


        }


    });





    // ===============================
    // TYPING
    // ===============================


    socket.on("typing",(data)=>{


        io.to(data.receiver)
        .emit(
            "user-typing",
            {
                sender:data.sender
            }
        );


    });



    socket.on("stop-typing",(data)=>{


        io.to(data.receiver)
        .emit(
            "user-stop-typing",
            {
                sender:data.sender
            }
        );


    });





    // ===============================
    // DISCONNECT
    // ===============================


    socket.on("disconnect",async()=>{


        if(socket.userId){


            onlineUsers.delete(socket.userId);



            await usermodel.findByIdAndUpdate(
                socket.userId,
                {
                    online:false
                }
            );



            io.emit(
                "user-offline",
                socket.userId
            );



          


        }


    });



});

server.listen(PORT, () => {
    console.log("Server Started");
});




