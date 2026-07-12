const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema({

    fileName: {
        type: String,
        required: true
    },

    storedName: {
        type: String,
        required: true
    },

    s3Key: {
        type: String,
        required: true
    },

    size: {
        type: Number,
        required: true
    },

    uploadDate: {
        type: Date,
        default: Date.now
    }

});

module.exports = mongoose.model("File", fileSchema);