import { describe, expect, it } from 'vitest'
import {
  assertAssignmentTransition,
  assertCanOpenRegistrationYear,
  assertCanStartPrimaryMembership,
  assertEndedMembershipCannotBeRestored,
  assertTeacherCanArchive,
  assertTeacherCanPermanentlyDelete,
  calculateLatestAttemptMetric,
  endMembership,
  ManagementInvariantError,
  transferClassroomOwner,
} from './invariants'
import type { ClassroomMembershipState, ClassroomState } from './types'

const classroom: ClassroomState = {
  id: 'class-8a',
  academicYearId: 'year-2026',
  currentTeacherId: 'teacher-mai',
  status: 'active',
}

const membership: ClassroomMembershipState = {
  id: 'membership-1',
  studentId: 'student-1',
  classroomId: classroom.id,
  academicYearId: classroom.academicYearId,
  isPrimary: true,
  status: 'active',
  joinedAt: 100,
  endedAt: null,
  endReason: null,
}

function expectCode(action: () => unknown, code: ManagementInvariantError['code']) {
  expect(action).toThrowError(ManagementInvariantError)
  try {
    action()
  } catch (error) {
    expect((error as ManagementInvariantError).code).toBe(code)
  }
}

describe('management domain invariants', () => {
  it('D01 rejects a second registration year', () => {
    expectCode(() => assertCanOpenRegistrationYear([
      { id: 'year-2025', status: 'active', registrationOpen: true },
      { id: 'year-2026', status: 'planning', registrationOpen: false },
    ], 'year-2026'), 'REGISTRATION_YEAR_CONFLICT')
  })

  it('D02 rejects a second active primary membership in the same year', () => {
    expectCode(() => assertCanStartPrimaryMembership({
      studentId: membership.studentId,
      studentTeacherId: classroom.currentTeacherId,
      studentStatus: 'active',
      classroom,
      academicYearStatus: 'active',
      academicYearId: classroom.academicYearId,
      existingMemberships: [membership],
    }), 'PRIMARY_MEMBERSHIP_CONFLICT')
  })

  it('D03 rejects a membership whose year differs from its classroom', () => {
    expectCode(() => assertCanStartPrimaryMembership({
      studentId: 'student-2',
      studentTeacherId: classroom.currentTeacherId,
      studentStatus: 'active',
      classroom,
      academicYearStatus: 'active',
      academicYearId: 'year-2027',
      existingMemberships: [],
    }), 'MEMBERSHIP_YEAR_MISMATCH')
  })

  it('D04 rejects a classroom owned by another teacher', () => {
    expectCode(() => assertCanStartPrimaryMembership({
      studentId: 'student-2',
      studentTeacherId: 'teacher-other',
      studentStatus: 'active',
      classroom,
      academicYearStatus: 'active',
      academicYearId: classroom.academicYearId,
      existingMemberships: [],
    }), 'MEMBERSHIP_TEACHER_MISMATCH')
  })

  it('D05 requires an end reason', () => {
    expectCode(() => endMembership(membership, 200, null), 'MEMBERSHIP_END_REASON_REQUIRED')
  })

  it('D06 keeps ended memberships immutable', () => {
    const ended = endMembership(membership, 200, 'moved_class')
    expectCode(() => assertEndedMembershipCannotBeRestored(ended), 'MEMBERSHIP_RESTORE_FORBIDDEN')
  })

  it('D07 closes the old owner period and opens a new one', () => {
    const result = transferClassroomOwner({
      classroom,
      assignments: [{
        id: 'owner-1', classroomId: classroom.id, teacherId: classroom.currentTeacherId,
        startedAt: 10, endedAt: null, changeReason: 'created', changedBy: 'admin-1',
      }],
      nextTeacherId: 'teacher-quang-hai',
      actorId: 'admin-1',
      reason: 'handoff',
      occurredAt: 300,
      nextAssignmentId: 'owner-2',
    })

    expect(result.classroom.currentTeacherId).toBe('teacher-quang-hai')
    expect(result.assignments).toEqual([
      expect.objectContaining({ id: 'owner-1', endedAt: 300 }),
      expect.objectContaining({ id: 'owner-2', teacherId: 'teacher-quang-hai', endedAt: null }),
    ])
  })

  it('D08 requires handoff before archiving a used teacher', () => {
    expectCode(() => assertTeacherCanArchive({
      activeOrClosedClassroomCount: 1,
      managedStudentCount: 0,
    }), 'TEACHER_HANDOFF_REQUIRED')
  })

  it('D09 rejects published assignment returning to draft', () => {
    expectCode(() => assertAssignmentTransition('published', 'draft'), 'ASSIGNMENT_TRANSITION_INVALID')
  })

  it('D10 calculates latest-attempt scores with equal student weighting', () => {
    const metric = calculateLatestAttemptMetric({
      activeStudentIds: ['student-1', 'student-2', 'student-3'],
      attempts: [
        { id: 'a1', studentId: 'student-1', unitKey: 'cube', score: 5, total: 10, createdAt: 10 },
        { id: 'a2', studentId: 'student-1', unitKey: 'cube', score: 9, total: 10, createdAt: 20 },
        { id: 'a3', studentId: 'student-1', unitKey: 'cylinder', score: 7, total: 10, createdAt: 30 },
        { id: 'a4', studentId: 'student-2', unitKey: 'cube', score: 10, total: 10, createdAt: 10 },
      ],
    })

    expect(metric.classroomAverage10).toBe(9)
    expect(metric.coverage).toEqual({ numerator: 2, denominator: 3 })
  })

  it('D11 only allows permanent deletion of a completely unused teacher', () => {
    expectCode(() => assertTeacherCanPermanentlyDelete({
      classroomOwnershipCount: 0,
      managedStudentHistoryCount: 1,
      assignmentCount: 0,
      learningResourceCount: 0,
    }), 'TEACHER_PERMANENT_DELETE_FORBIDDEN')

    expect(() => assertTeacherCanPermanentlyDelete({
      classroomOwnershipCount: 0,
      managedStudentHistoryCount: 0,
      assignmentCount: 0,
      learningResourceCount: 0,
    })).not.toThrow()
  })
})
