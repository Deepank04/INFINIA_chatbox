const express = require('express');
const route = express.Router();
const usermodel = require('../models/user');

const bcrypt = require('bcrypt');
const cookieparser = require('cookie-parser');
const jwt = require('jsonwebtoken');




const isLogged = async (req, res, next) => {

    try {

        // Check session
        if (!req.session.userid) {
            return res.redirect("/user");
        }

        // Check token
        const token = req.cookies.token;

        if (!token) {
            return res.redirect("/user");
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.SECRET_KEY);

        // Find user using session
        const user = await usermodel.findById(req.session.userid);

        if (!user) {
            req.session.destroy(() => {});
            res.clearCookie("token");
            return res.redirect("/user");
        }

        // Optional: verify the token belongs to the same user
        if (decoded.email !== user.email) {
            req.session.destroy(() => {});
            res.clearCookie("token");
            return res.redirect("/user");
        }

        req.user = user;

        next();

    } catch (err) {

        req.session.destroy(() => {});
        res.clearCookie("token");

        return res.redirect("/user");
    }

};



module.exports = isLogged;
