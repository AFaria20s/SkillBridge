import mongoose from 'mongoose'

// user: mensagem escrita por um membro; system: aviso automático (ex.: alguém entrou no projeto)
export const MESSAGE_TYPES = ['user', 'system']

const messageSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    // vazio nas mensagens de sistema
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    type: {
      type: String,
      enum: MESSAGE_TYPES,
      default: 'user',
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_document, returnedMessage) => {
        returnedMessage.id = returnedMessage._id.toString()
        delete returnedMessage._id
        return returnedMessage
      },
    },
  },
)

const Message = mongoose.model('Message', messageSchema)

export default Message
