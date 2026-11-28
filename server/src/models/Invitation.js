import mongoose from 'mongoose'

export const INVITATION_TYPES = ['invite', 'request']
export const INVITATION_STATUSES = ['pending_owner', 'pending_user', 'accepted', 'declined']

// invite: alguém da equipa convida um utilizador; request: o utilizador pede para entrar
const invitationSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    // utilizador que vai entrar no projeto
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // quem convidou, ou o próprio utilizador no caso de um pedido
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: INVITATION_TYPES,
      required: true,
    },
    // pending_owner: à espera do dono; pending_user: à espera do convidado
    status: {
      type: String,
      enum: INVITATION_STATUSES,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_document, returnedInvitation) => {
        returnedInvitation.id = returnedInvitation._id.toString()
        delete returnedInvitation._id
        return returnedInvitation
      },
    },
  },
)

const Invitation = mongoose.model('Invitation', invitationSchema)

export default Invitation
