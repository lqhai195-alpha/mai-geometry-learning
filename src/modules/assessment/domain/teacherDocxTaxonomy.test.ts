import { describe, expect, it } from 'vitest'
import { teacherCategoryLabel, teacherSourceCategoryLabel } from './teacherDocxTaxonomy'

describe('teacher Word taxonomy labels', () => {
  it('keeps the shape-specific wording of the source categories', () => {
    expect(teacherCategoryLabel('cylinder', 'surface_area')).toBe('Tính diện tích xung quanh, diện tích toàn phần')
    expect(teacherCategoryLabel('sphere', 'surface_area')).toBe('Diện tích mặt cầu')
    expect(teacherCategoryLabel('cube', 'surface_area')).toBe('Tính diện tích xung quanh')
    expect(teacherCategoryLabel('sphere', 'volume')).toBe('Thể tích hình cầu')
    expect(teacherSourceCategoryLabel('cube', 'elements', 'yếu tố cơ bản của hình lập phương', 'teacher-20261028-cube-008'))
      .toBe('Yếu tố cơ bản')
    expect(teacherSourceCategoryLabel('cube', 'elements', 'yếu tố cơ bản', 'teacher-20261028-cube-007'))
      .toBe('Yếu tố cơ bản')
    expect(teacherSourceCategoryLabel('sphere', 'volume', 'tổng hợp thể tích hình trụ và hình cầu', 'teacher-20261028-sphere-053'))
      .toBe('Tổng hợp thể tích hình trụ và hình cầu')
    expect(teacherSourceCategoryLabel('cube', 'volume', 'tính thể', 'teacher-20261028-cube-040'))
      .toBe('Tính thể tích')
    expect(teacherSourceCategoryLabel('square_pyramid', 'elements', 'yếu tố cơ bản của hình chóp tam giác đều', 'teacher-20261028-square_pyramid-001'))
      .toBe('Yếu tố cơ bản')
  })
})
