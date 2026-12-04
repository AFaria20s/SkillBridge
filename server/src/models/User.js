import mongoose from 'mongoose'
import { SKILL_LEVEL_MAX, SKILL_LEVEL_MIN } from '../utils/skills.js'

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
      min: SKILL_LEVEL_MIN,
      max: SKILL_LEVEL_MAX,
    },
  },
  { _id: false },
)

export const AVAILABILITY_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri']
export const AVAILABILITY_PERIODS = ['morning', 'afternoon']

// cada entrada é uma célula da grelha de disponibilidade (dia × período)
const availabilitySlotSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      required: true,
      enum: AVAILABILITY_DAYS,
    },
    period: {
      type: String,
      required: true,
      enum: AVAILABILITY_PERIODS,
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
    // só guardamos o hash do token de recuperação, nunca o token em si
    passwordResetTokenHash: {
      type: String,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },
    course: {
      type: String,
      trim: true,
      maxlength: 150,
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
      type: [availabilitySlotSchema],
      default: [],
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
        delete returnedUser.passwordResetTokenHash
        delete returnedUser.passwordResetExpiresAt

        // utilizadores antigos guardavam a disponibilidade como { days, timeSlots }
        if (Array.isArray(returnedUser.availability)) {
          returnedUser.availability = returnedUser.availability.filter((slot) => slot?.day && slot?.period)
        } else if (returnedUser.availability !== undefined) {
          returnedUser.availability = []
        }

        return returnedUser
      },
    },
  },
)

const User = mongoose.model('User', userSchema)

export default User