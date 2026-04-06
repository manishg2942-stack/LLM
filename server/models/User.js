import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const parsedResumeSchema = new mongoose.Schema(
  {
    resumeText: {
      type: String,
      default: ""
    },
    skills: {
      type: [String],
      default: []
    },
    projects: {
      type: [String],
      default: []
    },
    experience: {
      type: [String],
      default: []
    },
    fileName: String,
    uploadedAt: Date
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true,
      minlength: 6
    },
    parsedResume: {
      type: parsedResumeSchema,
      default: () => ({})
    }
  },
  {
    timestamps: true
  }
);

userSchema.pre("save", async function savePassword(next) {
  if (!this.isModified("password")) {
    return next();
  }

  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
