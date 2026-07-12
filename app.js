require("dotenv").config();

const express = require("express");
const path = require("path");

const connectDB = require("./config/db");
const authRoutes = require("./routes/auth");

const File = require("./models/file");

const s3 = require("./config/s3");
const {
    GetObjectCommand,
    DeleteObjectCommand
} = require("@aws-sdk/client-s3");

const app = express()
// Connect Database
connectDB();

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Static Files
app.use(express.static(path.join(__dirname, "public")));

// Routes
app.use("/", authRoutes);

// Home
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "views", "home.html"));
});

// Login
app.get("/login", (req, res) => {
    res.sendFile(path.join(__dirname, "views", "login.html"));
});

// Register
app.get("/register", (req, res) => {
    res.sendFile(path.join(__dirname, "views", "register.html"));
});

// Dashboard
app.get("/dashboard", async (req, res) => {

    try {

        const files = await File.find();

        let html = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Cloud Storage Dashboard</title>
            <script src="https://cdn.tailwindcss.com"></script>
        </head>

        <body class="bg-gray-100">

        <nav class="bg-blue-600 text-white p-5">
            <h1 class="text-3xl font-bold">
                Cloud Storage Dashboard
            </h1>
        </nav>

        <div class="max-w-5xl mx-auto mt-10">

        <form
        action="/upload"
        method="POST"
        enctype="multipart/form-data">

        <input
        type="file"
        name="myfile"
        required
        class="border p-2">

        <button
        class="bg-green-600 text-white px-5 py-2 rounded ml-3">

        Upload

        </button>

        </form>

        <h2 class="text-3xl font-bold mt-10 mb-5">
        Uploaded Files
        </h2>
        `;

        files.forEach(file => {

            html += `

            <div class="bg-white shadow rounded p-5 mb-4 flex justify-between items-center">

                <div>

                    <h3 class="font-bold">${file.fileName}</h3>

                    <p>${(file.size / 1024).toFixed(2)} KB</p>

                </div>

                <div class="space-x-3">

                    <a
                    href="/download/${file.storedName}"
                    class="bg-blue-600 text-white px-4 py-2 rounded">

                    Download

                    </a>

                    <a
                    href="/delete/${file._id}"
                    class="bg-red-600 text-white px-4 py-2 rounded">

                    Delete

                    </a>

                </div>

            </div>

            `;

        });

        html += `
        </div>

        </body>
        </html>
        `;

        res.send(html);

    } catch (error) {

        console.log(error);

        res.send("Dashboard Error");

    }

});

// Download

app.get("/download/:filename", async (req, res) => {

    try {

        const command = new GetObjectCommand({
            Bucket: process.env.AWS_BUCKET_NAME,
            Key: req.params.filename
        });

        const data = await s3.send(command);

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${req.params.filename}"`
        );

        data.Body.pipe(res);

    } catch (error) {

        console.log(error);
        res.send("Download Failed");

    }

});

// Delete
app.get("/delete/:id", async (req, res) => {

    try {

        const file = await File.findById(req.params.id);

        if (!file) {
            return res.send("File Not Found");
        }

        await s3.send(
            new DeleteObjectCommand({
                Bucket: process.env.AWS_BUCKET_NAME,
                Key: file.s3Key
            })
        );

        await File.findByIdAndDelete(req.params.id);

        res.redirect("/dashboard");

    } catch (error) {

        console.log(error);
        res.send("Delete Failed");

    }

});

// Start Server

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});