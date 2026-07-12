const express = require("express");
const router = express.Router();

const User = require("../models/User");
const File = require("../models/File");

const multer = require("multer");
const express = require("express");
const router = express.Router();

const User = require("../models/User");
const File = require("../models/File");

const multer = require("multer");
const fs = require("fs");

const s3 = require("../config/s3");
const { PutObjectCommand } = require("@aws-sdk/client-s3");

// Multer Configuration

const storage = multer.diskStorage({

    destination: function (req, file, cb) {

        cb(null, "uploads");

    },

    filename: function (req, file, cb) {

        cb(null, Date.now() + "-" + file.originalname);

    }

});

const upload = multer({
    storage: storage
});

// Register

router.post("/register", async (req, res) => {

    try {

        const { name, email, password } = req.body;

        const existingUser = await User.findOne({ email });

        if (existingUser) {

            return res.send("Email already exists!");

        }

        const user = new User({
            name,
            email,
            password
        });

        await user.save();

        res.redirect("/login");

    }

    catch (error) {

        console.log(error);

        res.send("Registration Failed");

    }

});

// Login

router.post("/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        const user = await User.findOne({
            email,
            password
        });

        if (!user) {

            return res.send("Invalid Email or Password");

        }

        res.redirect("/dashboard");

    }

    catch (error) {

        console.log(error);

        res.send("Login Failed");

    }

});

// Upload
router.post("/upload", upload.single("myfile"), async (req, res) => {

    try {

        const fileContent = fs.readFileSync(req.file.path);

        const params = {

            Bucket: process.env.AWS_BUCKET_NAME,

            Key: req.file.filename,

            Body: fileContent,

            ContentType: req.file.mimetype

        };

        await s3.send(new PutObjectCommand(params));

        const file = new File({

            fileName: req.file.originalname,

            storedName: req.file.filename,

            size: req.file.size,

            s3Key: req.file.filename

        });

        await file.save();

        // Delete temporary local file
        fs.unlinkSync(req.file.path);

        res.redirect("/dashboard");

    }

    catch (error) {

        console.log(error);

        res.send("Upload Failed");

    }

});

module.exports = router;