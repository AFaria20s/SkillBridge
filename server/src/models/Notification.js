import mongoose from 'mongoose'

// invitation_received: convite à espera do utilizador; approval_needed: convite ou pedido à espera do dono
export const NOTIFICATION_TYPES = [
  'invitation_received',
  'approval_needed',
  'invitation_accepted',
  'invitation_declined',
]

const notificationSchema = new mongoose.Schema(
  {
    // utilizador que recebe a notificação
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // utilizador que fez a ação que gerou a notificação
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    invitation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Invitation',
      required: true,
    },
    read: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_document, returnedNotification) => {
        returnedNotification.id = returnedNotification._id.toString()
        delete returnedNotification._id
        return returnedNotification
      },
    },
  },
)

const Notification = mongoose.model('Notification', notificationSchema)

export default Notification
