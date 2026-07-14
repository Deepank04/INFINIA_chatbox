const express = require("express");

const router = express.Router();

const statusmodel = require("../models/status");
const usermodel = require("../models/user");
const isLogged = require("../controller/middleware");

const upload = require("../config/multer");

router.get("/status",async (req,res)=>{

    let user = await usermodel.findById(req.session.userid);
       const statuses = await statusmodel.find()
        .populate("user")
        .sort({createdAt:-1});

    res.render("statuspages/status",{
        user,
        statuses
    });
});

router.post("/status/update", isLogged, upload.single("statusImage"), async (req, res) => {

    try {

        const user = await usermodel.findById(req.session.userid);

        if (!user) {
            return res.send("User not found");
        }

        let image = "";
        let imageType = "";

        if (req.file) {

            image = req.file.buffer.toString("base64");
            imageType = req.file.mimetype;

        }

const status = await statusmodel.create({

    user: user._id,

    image,

    imageType,

    text: req.body.text

});

    await status.populate("user");

    req.app.get("io").emit("statusCreated", status);

res.status(200).json({
    success: true
});

    } catch (err) {

    console.error(err);

    res.status(500).json({
        success: false,
        error: err.message
    });

}

});


router.get("/view/:id", isLogged, async (req, res) => {

    try {

       
        const user = await usermodel.findById(req.session.userid);

        const status = await statusmodel
            .findById(req.params.id)
            .populate("user");

        if (!status) {
            return res.status(404).send("Status not found");
        }

        // Add viewer only if it's not the owner and not already viewed
        if (
            !status.user._id.equals(user._id) &&
            !status.viewers.includes(user._id)
        ) {
            status.viewers.push(user._id);
            await status.save();
        }

        res.render("statuspages/statusview", {
            status,
            currentUser:user
        });

    } catch (err) {

        console.log(err);
        res.status(500).send("Server Error");

    }

});


router.delete("/delete/:id", isLogged, async (req, res) => {

    try {

        const status = await statusmodel.findById(req.params.id);

        if (!status) {
            return res.sendStatus(404);
        }

        if (status.user.toString() !== req.user._id.toString()) {
            return res.sendStatus(403);
        }

        await statusmodel.findByIdAndDelete(req.params.id);

        // Notify everyone
        req.app.get("io").emit("statusDeleted", req.params.id);

        res.sendStatus(200);

    } catch (err) {

        console.log(err);
        res.sendStatus(500);

    }

});

module.exports = router;