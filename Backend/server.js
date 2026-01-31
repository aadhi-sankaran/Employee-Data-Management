const mongoose = require('mongoose');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const userSchema = new mongoose.Schema({
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'admin' },
    name: String,
    email: { type: String, required: true },
    age: Number,
    location: String,
    mobile: String,
    parentMobile: String,
    adhaar: String,
    role: String
}, { timestamps: true });

const userModel = mongoose.model("user", userSchema);

const adminSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }
}, { timestamps: true });

const AdminModel = mongoose.model("admin", adminSchema);

app.post("/register", async (req, res) => {
    try {
        const { username, email, password } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newAdmin = new AdminModel({ username, email, password: hashedPassword });
        await newAdmin.save();
        res.status(201).json({ success: true, message: "Admin registered successfully!" });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(400).json({ success: false, message: "Username or Email already exists" });
        }
        res.status(500).json({ success: false, message: "Registration failed" });
    }
});

app.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;
        const admin = await AdminModel.findOne({ username });
        if (!admin) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }
        const isMatch = await bcrypt.compare(password, admin.password);
        if (isMatch) {
            res.status(200).json({
                success: true,
                message: "Login successful",
                adminId: admin._id,
                username: admin.username
            });
        } else {
            res.status(401).json({ success: false, message: "Invalid credentials" });
        }
    } catch (err) {
        res.status(500).json({ success: false, message: "Server error" });
    }
});

app.get("/", async (req, res) => {
    try {
        const data = await userModel.find().sort({ createdAt: -1 });
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.get("/users/:adminId", async (req, res) => {
    try {
        const data = await userModel.find({ adminId: req.params.adminId }).sort({ createdAt: -1 });
        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

app.post("/create", async (req, res) => {
    try {
        const newUser = new userModel(req.body);
        const savedData = await newUser.save();
        res.status(201).json({ success: true, message: "User saved", data: savedData });
    } catch (err) {
        res.status(500).json({ success: false, message: "Save failed" });
    }
});

app.put("/update/:id", async (req, res) => {
    try {
        const updatedUser = await userModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.status(200).json({ success: true, data: updatedUser });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.delete("/delete/:id", async (req, res) => {
    try {
        await userModel.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: "Deleted successfully" });
    } catch (err) {
        res.status(500).json({ success: false, message: "Delete failed" });
    }
});

if (!MONGODB_URI) {
    process.exit(1);
}

mongoose.connect(MONGODB_URI)
    .then(() => {
        app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    })
    .catch(err => {
        console.error(err);
    });