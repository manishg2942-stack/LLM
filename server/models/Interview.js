import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["assistant", "user", "system"],
      required: true
    },
    content: {
      type: String,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const feedbackSchema = new mongoose.Schema(
  {
    strengths: {
      type: [String],
      default: []
    },
    weaknesses: {
      type: [String],
      default: []
    },
    suggestions: {
      type: [String],
      default: []
    },
    summary: {
      type: String,
      default: ""
    },
    detailedRatings: {
      technicalKnowledge: {
        type: Number,
        default: null
      },
      problemSolving: {
        type: Number,
        default: null
      },
      communication: {
        type: Number,
        default: null
      },
      fluency: {
        type: Number,
        default: null
      },
      resumeAlignment: {
        type: Number,
        default: null
      }
    },
    analysis: {
      technicalReview: {
        type: String,
        default: ""
      },
      communicationReview: {
        type: String,
        default: ""
      },
      fluencyReview: {
        type: String,
        default: ""
      },
      resumeReview: {
        type: String,
        default: ""
      },
      overallReview: {
        type: String,
        default: ""
      }
    }
  },
  { _id: false }
);

const dsaExampleSchema = new mongoose.Schema(
  {
    input: {
      type: String,
      default: ""
    },
    output: {
      type: String,
      default: ""
    },
    explanation: {
      type: String,
      default: ""
    }
  },
  { _id: false }
);

const dsaProblemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: ""
    },
    statement: {
      type: String,
      default: ""
    },
    inputFormat: {
      type: String,
      default: ""
    },
    outputFormat: {
      type: String,
      default: ""
    },
    constraints: {
      type: [String],
      default: []
    },
    examples: {
      type: [dsaExampleSchema],
      default: []
    },
    testCases: {
      type: [String],
      default: []
    },
    starterPrompt: {
      type: String,
      default: ""
    }
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    resumeText: {
      type: String,
      default: ""
    },
    questions: {
      type: [String],
      default: []
    },
    answers: {
      type: [String],
      default: []
    },
    messages: {
      type: [messageSchema],
      default: []
    },
    topic: {
      type: String,
      enum: ["DSA", "Backend", "System Design"],
      default: "DSA"
    },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Medium"
    },
    dsaProblem: {
      type: dsaProblemSchema,
      default: null
    },
    feedback: {
      type: feedbackSchema,
      default: () => ({})
    },
    score: {
      type: Number,
      default: null
    },
    status: {
      type: String,
      enum: ["active", "completed"],
      default: "active"
    },
    durationSeconds: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

const Interview = mongoose.model("Interview", interviewSchema);

export default Interview;
