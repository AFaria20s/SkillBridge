import { ApiError } from '../../api/client.js'

// competências sugeridas no protótipo; o utilizador pode juntar outras
export const SKILL_CATALOG = ['React', 'Node.js', 'UI/UX', 'Docker', 'MongoDB', 'Socket.IO', 'Figma', 'Python']

export const MAX_SKILL_LEVEL = 3

export const AVAILABILITY_DAYS = [
  { value: 'mon', label: 'Seg', name: 'segunda' },
  { value: 'tue', label: 'Ter', name: 'terça' },
  { value: 'wed', label: 'Qua', name: 'quarta' },
  { value: 'thu', label: 'Qui', name: 'quinta' },
  { value: 'fri', label: 'Sex', name: 'sexta' },
]

export const AVAILABILITY_PERIODS = [
  { value: 'morning', label: 'Manhã', hours: '09-13h' },
  { value: 'afternoon', label: 'Tarde', hours: '14-18h' },
]

function sameName(a, b) {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

// junta o catálogo com as competências do utilizador; as ativas aparecem primeiro
export function buildSkillOptions(userSkills = []) {
  const options = SKILL_CATALOG.map((name) => {
    const match = userSkills.find((skill) => sameName(skill.name, name))
    return { name, level: match?.level ?? 0 }
  })

  for (const skill of userSkills) {
    if (!options.some((option) => sameName(option.name, skill.name))) {
      options.push({ name: skill.name, level: skill.level })
    }
  }

  return [...options.filter((option) => option.level > 0), ...options.filter((option) => option.level === 0)]
}

// sem nível → Básico → Intermédio → Avançado → sem nível
export function nextSkillLevel(level) {
  return level >= MAX_SKILL_LEVEL ? 0 : level + 1
}

export function cycleSkill(skills, name) {
  const existing = skills.find((skill) => sameName(skill.name, name))

  if (!existing) {
    return [...skills, { name, level: 1 }]
  }

  const level = nextSkillLevel(existing.level)

  return level === 0
    ? skills.filter((skill) => skill !== existing)
    : skills.map((skill) => (skill === existing ? { ...skill, level } : skill))
}

export function addSkill(skills, rawName) {
  const name = rawName.trim()

  if (!name || skills.some((skill) => sameName(skill.name, name))) {
    return skills
  }

  return [...skills, { name, level: 1 }]
}

export function hasSlot(availability, day, period) {
  return availability.some((slot) => slot.day === day && slot.period === period)
}

export function toggleSlot(availability, day, period) {
  return hasSlot(availability, day, period)
    ? availability.filter((slot) => !(slot.day === day && slot.period === period))
    : [...availability, { day, period }]
}

export function getInitials(name) {
  return String(name || '?')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export function describeProfileError(error) {
  if (error instanceof ApiError && error.status === 400) {
    return 'Alguns dados não são válidos. Verifica o nome (2 a 100 caracteres), o curso e a bio.'
  }

  return error?.message || 'Não foi possível guardar o perfil.'
}
