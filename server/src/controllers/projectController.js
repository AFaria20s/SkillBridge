import mongoose from 'mongoose'
import { z } from 'zod'
import Project, { JOIN_POLICIES, PROJECT_STATUSES } from '../models/Project.js'
import Invitation from '../models/Invitation.js'
import User from '../models/User.js'
import { SKILL_LEVEL_MAX, SKILL_LEVEL_MIN } from '../utils/skills.js'
import { calculateCompatibility } from '../services/matchingService.js'

const USER_PUBLIC_FIELDS = 'name course skills availability'

const requiredSkillSchema = z.object({
  name: z.string().trim().min(1).max(50),
  level: z.number().int().min(SKILL_LEVEL_MIN).max(SKILL_LEVEL_MAX),
})

const createProjectSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(1).max(2000),
  requiredSkills: z.array(requiredSkillSchema).max(20).optional(),
  maxMembers: z.number().int().min(2).max(20).optional(),
  joinPolicy: z.enum(JOIN_POLICIES).optional(),
})

const updateProjectSchema = createProjectSchema
  .extend({ status: z.enum(PROJECT_STATUSES) })
  .partial()

const listQuerySchema = z.object({
  status: z.enum(PROJECT_STATUSES).optional(),
  skill: z.string().trim().min(1).max(50).optional(),
  search: z.string().trim().min(1).max(100).optional(),
})

// resposta 400 com os campos que falharam a validação do Zod
function validationError(response, error) {
  return response.status(400).json({
    error: 'Invalid request data',
    details: error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    })),
  })
}

// escapa os caracteres especiais para a pesquisa não ser tratada como regex
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// preenche o dono e os membros; serve para queries (Project.find) e para documentos
function populateUsers(target) {
  return target.populate([
    { path: 'owner', select: USER_PUBLIC_FIELDS },
    { path: 'members', select: USER_PUBLIC_FIELDS },
  ])
}

// procura o projeto e confirma que quem pede é o dono; se não, responde e devolve null
async function findOwnedProject(request, response) {
  const { id } = request.params

  if (!mongoose.isValidObjectId(id)) {
    response.status(404).json({ error: 'Project not found' })
    return null
  }

  const project = await Project.findById(id)

  if (!project) {
    response.status(404).json({ error: 'Project not found' })
    return null
  }

  if (project.owner.toString() !== request.userId) {
    response.status(403).json({ error: 'Only the project owner can do this' })
    return null
  }

  return project
}

// lista os projetos com filtros e a compatibilidade com o utilizador
export async function listProjects(request, response, next) {
  const result = listQuerySchema.safeParse(request.query)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const { status, skill, search } = result.data
    const filter = {}

    if (status) {
      filter.status = status
    }

    if (skill) {
      filter['requiredSkills.name'] = new RegExp(`^${escapeRegex(skill)}$`, 'i')
    }

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i')
      filter.$or = [{ title: pattern }, { description: pattern }]
    }

    const [projects, user] = await Promise.all([
      populateUsers(Project.find(filter).sort({ createdAt: -1 })),
      User.findById(request.userId).select('skills availability'),
    ])

    return response.json({
      projects: projects.map((project) => {
        const serializedProject = project.toJSON()

        return {
          ...serializedProject,
          compatibility: user ? calculateCompatibility(user, project) : null,
        }
      }),
    })
  } catch (error) {
    return next(error)
  }
}

// detalhe de um projeto
export async function getProject(request, response, next) {
  const { id } = request.params

  if (!mongoose.isValidObjectId(id)) {
    return response.status(404).json({ error: 'Project not found' })
  }

  try {
    const project = await populateUsers(Project.findById(id))

    if (!project) {
      return response.status(404).json({ error: 'Project not found' })
    }

    return response.json({ project: project.toJSON() })
  } catch (error) {
    return next(error)
  }
}

// cria um projeto; o criador fica dono e primeiro membro
export async function createProject(request, response, next) {
  const result = createProjectSchema.safeParse(request.body)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const project = await Project.create({
      ...result.data,
      owner: request.userId,
      members: [request.userId],
    })

    await populateUsers(project)

    return response.status(201).json({ project: project.toJSON() })
  } catch (error) {
    return next(error)
  }
}

// edita um projeto (só o dono)
export async function updateProject(request, response, next) {
  const result = updateProjectSchema.safeParse(request.body)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const project = await findOwnedProject(request, response)

    if (!project) {
      return undefined
    }

    const { maxMembers } = result.data

    if (maxMembers !== undefined && maxMembers < project.members.length) {
      return response.status(400).json({
        error: 'maxMembers cannot be lower than the current number of members',
      })
    }

    project.set(result.data)
    await project.save()
    await populateUsers(project)

    return response.json({ project: project.toJSON() })
  } catch (error) {
    return next(error)
  }
}

// apaga um projeto (só o dono)
export async function deleteProject(request, response, next) {
  try {
    const project = await findOwnedProject(request, response)

    if (!project) {
      return undefined
    }

    // apaga também os convites do projeto para não ficarem órfãos
    await Invitation.deleteMany({ project: project._id })
    await project.deleteOne()

    return response.sendStatus(204)
  } catch (error) {
    return next(error)
  }
}
