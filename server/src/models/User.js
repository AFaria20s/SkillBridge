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
    // tokens de sessão emitidos antes desta data deixam de ser aceites
    passwordChangedAt: {
      type: Date,
      select: false,
    },
    // as contas novas começam com false e só ficam ativas depois de confirmar o email.
    // contas antigas não têm o campo e contam como confirmadas (ver isEmailVerified)
    emailVerified: {
      type: Boolean,
    },
    emailVerificationTokenHash: {
      type: String,
      select: false,
    },
    emailVerificationExpiresAt: {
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
        delete returnedUser.passwordChangedAt
        delete returnedUser.emailVerificationTokenHash
        delete returnedUser.emailVerificationExpiresAt
        returnedUser.emailVerified = returnedUser.emailVerified !== false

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

// só as contas criadas depois da confirmação de email existir podem estar por confirmar
export function isEmailVerified(user) {
  return user.emailVerified !== false
}

const User = mongoose.model('User', userSchema)

export default User