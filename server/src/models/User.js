import mongoose from 'mongoose'

const skillSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    level: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
  },
  { _id: false },
)

const availabilitySchema = new mongoose.Schema(
  {
    days: {
      type: [String],
      default: [],
    },
    timeSlots: {
      type: [String],
      default: [],
    },
  },
  { _id: false },
)

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    course: {
      type: String,
      trim: true,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    skills: {
      type: [skillSchema],
      default: [],
    },
    availability: {
      type: availabilitySchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_document, returnedUser) => {
        returnedUser.id = returnedUser._id.toString()
        delete returnedUser._id
        delete returnedUser.passwordHash
        return returnedUser
      },
    },
  },
)

const User = mongoose.model('User', userSchema)

export default User