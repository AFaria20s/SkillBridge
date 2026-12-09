import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import ProjectCard from './ProjectCard.jsx'

const project = {
  id: 'p1',
  title: 'App de horários',
  description: 'Uma app para organizar horários',
  status: 'open',
  requiredSkills: [{ name: 'React', level: 3 }],
  members: [{ id: 'u1' }, { id: 'u2' }],
  maxMembers: 4,
  owner: { id: 'u1', name: 'Ana' },
  createdAt: '2026-11-30T10:00:00.000Z',
}

// o cartão tem um Link, por isso precisa de um router à volta
function renderCard(props) {
  return render(
    <MemoryRouter>
      <ProjectCard project={project} {...props} />
    </MemoryRouter>,
  )
}

describe('ProjectCard', () => {
  it('mostra os dados do projeto e liga para a página de detalhes', () => {
    renderCard({ isOwner: false })

    expect(screen.getByRole('link', { name: 'App de horários' }).getAttribute('href')).toBe('/app/projetos/p1')
    expect(screen.getByText('Aberto')).toBeTruthy()
    expect(screen.getByText('2/4')).toBeTruthy()
    expect(screen.getByText('Ana')).toBeTruthy()
    expect(screen.getByText('React')).toBeTruthy()
  })

  it('não mostra os botões de dono a outros utilizadores', () => {
    renderCard({ isOwner: false })

    expect(screen.queryByRole('button')).toBeNull()
  })

  it('mostra a percentagem de compatibilidade quando está disponível', () => {
    renderCard({ isOwner: false, compatibility: { score: 82 } })

    expect(screen.getByText('82%')).toBeTruthy()
    expect(screen.getByLabelText('82% de compatibilidade com o teu perfil').className).toContain(
      'project-compatibility--high',
    )
  })

  it('o dono pode fechar e apagar o projeto', () => {
    const onToggleStatus = vi.fn()
    const onDelete = vi.fn()
    renderCard({ isOwner: true, isBusy: false, onToggleStatus, onDelete })

    fireEvent.click(screen.getByRole('button', { name: 'Fechar projeto' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apagar' }))

    expect(screen.getByText('Ti')).toBeTruthy()
    expect(onToggleStatus).toHaveBeenCalledWith(project)
    expect(onDelete).toHaveBeenCalledWith(project)
  })

  it('desativa os botões enquanto uma ação está a decorrer', () => {
    renderCard({ isOwner: true, isBusy: true, onToggleStatus: vi.fn(), onDelete: vi.fn() })

    expect(screen.getByRole('button', { name: 'Apagar' }).disabled).toBe(true)
  })
})
