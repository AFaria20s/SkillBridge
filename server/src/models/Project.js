import mongoose from 'mongoose'
import { SKILL_LEVEL_MAX, SKILL_LEVEL_MIN } from '../utils/skills.js'

export const PROJECT_STATUSES = ['open', 'closed']
export const JOIN_POLICIES = ['owner_only', 'members']

const requiredSkillSchema = new mongoose.Schema(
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

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    requiredSkills: {
      type: [requiredSkillSchema],
      default: [],
    },
    maxMembers: {
      type: Number,
      min: 2,
      max: 20,
      default: 4,
    },
    members: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: 'open',
    },
    // owner_only: só o dono convida; members: membros convidam e outros podem pedir para entrar
    joinPolicy: {
      type: String,
      enum: JOIN_POLICIES,
      default: 'owner_only',
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_document, returnedProject) => {
        returnedProject.id = returnedProject._id.toString()
        delete returnedProject._id
        return returnedProject
      },
    },
  },
)

const Project = mongoose.model('Project', projectSchema)

export default Project
