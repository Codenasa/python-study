import { describe, expect, it } from 'vitest'
import { allTaskIds, curriculum, learningProjects } from './curriculum'

describe('curriculum', () => {
  it('contains twelve six-day weeks with stable unique task ids', () => {
    expect(curriculum).toHaveLength(12)
    expect(curriculum.every((week) => week.tasks.length === 6)).toBe(true)
    expect(new Set(allTaskIds).size).toBe(72)
    expect(allTaskIds).toEqual(
      Array.from({ length: 12 }, (_, week) =>
        Array.from({ length: 6 }, (_, day) => `w${week + 1}-d${day + 1}`),
      ).flat(),
    )
  })

  it('defines the four project milestones from the design', () => {
    expect(learningProjects.map((project) => project.options)).toEqual([
      ['计算器', '猜数字游戏'],
      ['通讯录', '成绩统计程序'],
      ['记账程序', '图书管理系统'],
      ['自动化', 'Web', '数据分析'],
    ])
  })
})
