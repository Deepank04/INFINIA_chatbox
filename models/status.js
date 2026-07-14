const mongoose = require("mongoose");

const statusSchema = new mongoose.Schema({

    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },

    image:{
        type:String,
        default:""
    },
        createdAt: {
        type: Date,
        default: Date.now,
        expires: 86400   // 24 hours (60 × 60 × 24)
    },

    text:{
        type:String,
        default:""
    },

    viewers:[{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User"
    }]

},{
    timestamps:true
});

module.exports = mongoose.model("Status",statusSchema);