function roundPercentage(value) {
  return Math.round(value)
}

function getSkillScore(userSkills, requiredSkills) {
  if (requiredSkills.length === 0) {
    return null
  }

  const skillsByName = new Map(userSkills.map((skill) => [skill.name.toLowerCase(), skill.level]))
  const total = requiredSkills.reduce((sum, requiredSkill) => {
    const level = skillsByName.get(requiredSkill.name.toLowerCase()) ?? 0
    return sum + Math.min(level / requiredSkill.level, 1)
  }, 0)

  return roundPercentage((total / requiredSkills.length) * 100)
}

function normalizeAvailability(availability) {
  return Array.isArray(availability)
    ? availability.filter((slot) => slot?.day && slot?.period)
    : []
}

function getAvailabilityScore(userAvailability, members) {
  const userSlotsList = normalizeAvailability(userAvailability)

  if (userSlotsList.length === 0) {
    return null
  }

  const memberAvailability = members
    .map((member) => normalizeAvailability(member.availability))
    .filter((availability) => availability.length > 0)

  if (memberAvailability.length === 0) {
    return null
  }

  const toSlotSet = (slots) =>
    new Set(slots.map(({ day, period }) => `${day}:${period}`))
  const userSlots = toSlotSet(userSlotsList)

  if (userSlots.size === 0) {
    return null
  }

  const memberScores = memberAvailability.map((availability) => {
    const memberSlots = toSlotSet(availability)
    const unionSize = new Set([...userSlots, ...memberSlots]).size

    if (unionSize === 0) {
      return null
    }

    const overlap = [...userSlots].filter((slot) => memberSlots.has(slot)).length
    return (overlap / unionSize) * 100
  })
  const availableScores = memberScores.filter((score) => score !== null)

  return availableScores.length > 0
    ? roundPercentage(availableScores.reduce((sum, score) => sum + score, 0) / availableScores.length)
    : null
}

export function calculateCompatibility(user, project) {
  const scores = [
    getSkillScore(user.skills ?? [], project.requiredSkills ?? []),
    getAvailabilityScore(user.availability ?? [], project.members ?? []),
  ]
  const availableScores = scores.filter((score) => score !== null)
  const score =
    availableScores.length > 0
      ? roundPercentage(availableScores.reduce((sum, criterionScore) => sum + criterionScore, 0) / availableScores.length)
      : null

  return {
    score,
    criteria: [
      { key: 'skills', label: 'Competências', score: scores[0], available: scores[0] !== null },
      { key: 'availability', label: 'Disponibilidade', score: scores[1], available: scores[1] !== null },
      { key: 'desiredGrade', label: 'Nota pretendida', score: null, available: false },
    ],
  }
}
