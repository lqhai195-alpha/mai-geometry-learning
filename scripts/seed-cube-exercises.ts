/**
 * Generate and seed exercise bank for cube (hình lập phương)
 * Creates 45 exercises covering recognition, objects, formulas, and matching topics
 */

import 'dotenv/config'
import { createClient } from '@libsql/client/http'
import { drizzle } from 'drizzle-orm/libsql/http'
import { exerciseBank } from '../src/db/schema'
import { nanoid } from 'nanoid'

const url = process.env.TURSO_URL?.trim()
const authToken = process.env.TURSO_AUTH_TOKEN?.trim()

if (!url) {
  throw new Error('TURSO_URL is required in .env.local')
}

const client = createClient({ url, authToken })
const db = drizzle(client)

// ========== RECOGNITION EXERCISES (10 questions) ==========
const recognitionExercises = [
  {
    difficulty: 'easy',
    questionType: 'choice',
    prompt: 'Hình lập phương có bao nhiêu mặt?',
    options: JSON.stringify(['4 mặt', '5 mặt', '6 mặt', '8 mặt']),
    answer: '6 mặt',
    explanation: 'Hình lập phương có 6 mặt đều là hình vuông bằng nhau.',
  },
  {
    difficulty: 'easy',
    questionType: 'choice',
    prompt: 'Hình lập phương có bao nhiêu cạnh?',
    options: JSON.stringify(['8 cạnh', '10 cạnh', '12 cạnh', '16 cạnh']),
    answer: '12 cạnh',
    explanation: 'Hình lập phương có 12 cạnh bằng nhau.',
  },
  {
    difficulty: 'easy',
    questionType: 'choice',
    prompt: 'Hình lập phương có bao nhiêu đỉnh?',
    options: JSON.stringify(['4 đỉnh', '6 đỉnh', '8 đỉnh', '12 đỉnh']),
    answer: '8 đỉnh',
    explanation: 'Hình lập phương có 8 đỉnh.',
  },
  {
    difficulty: 'medium',
    questionType: 'choice',
    prompt: 'Các mặt của hình lập phương là hình gì?',
    options: JSON.stringify(['Hình chữ nhật', 'Hình vuông', 'Hình thoi', 'Hình tam giác']),
    answer: 'Hình vuông',
    explanation: 'Tất cả các mặt của hình lập phương đều là hình vuông bằng nhau.',
  },
  {
    difficulty: 'medium',
    questionType: 'choice',
    prompt: 'Độ dài các cạnh của hình lập phương như thế nào?',
    options: JSON.stringify(['Khác nhau', 'Có 4 cạnh dài, 8 cạnh ngắn', 'Bằng nhau', 'Không xác định']),
    answer: 'Bằng nhau',
    explanation: 'Tất cả 12 cạnh của hình lập phương đều có độ dài bằng nhau.',
  },
  {
    difficulty: 'medium',
    questionType: 'choice',
    prompt: 'Mỗi đỉnh của hình lập phương là giao điểm của bao nhiêu cạnh?',
    options: JSON.stringify(['2 cạnh', '3 cạnh', '4 cạnh', '6 cạnh']),
    answer: '3 cạnh',
    explanation: 'Mỗi đỉnh của hình lập phương là giao điểm của 3 cạnh.',
  },
  {
    difficulty: 'hard',
    questionType: 'choice',
    prompt: 'Có bao nhiêu mặt chéo trong hình lập phương?',
    options: JSON.stringify(['4', '6', '8', '12']),
    answer: '6',
    explanation: 'Hình lập phương có 6 mặt phẳng chéo (qua 2 cạnh đối diện).',
  },
  {
    difficulty: 'hard',
    questionType: 'choice',
    prompt: 'Hình lập phương có bao nhiêu đường chéo không gian?',
    options: JSON.stringify(['2', '4', '6', '8']),
    answer: '4',
    explanation: 'Hình lập phương có 4 đường chéo không gian nối 2 đỉnh đối nhau.',
  },
  {
    difficulty: 'easy',
    questionType: 'blank',
    prompt: 'Hình lập phương có ____ mặt, ____ cạnh và ____ đỉnh.',
    options: null,
    answer: '6, 12, 8',
    explanation: 'Hình lập phương có 6 mặt, 12 cạnh và 8 đỉnh.',
  },
  {
    difficulty: 'medium',
    questionType: 'blank',
    prompt: 'Mỗi mặt của hình lập phương là hình ____ có cạnh bằng ____ với cạnh của hình lập phương.',
    options: null,
    answer: 'vuông, bằng',
    explanation: 'Mỗi mặt là hình vuông có cạnh bằng cạnh của hình lập phương.',
  },
]

// ========== OBJECTS EXERCISES (10 questions) ==========
const objectsExercises = [
  {
    difficulty: 'easy',
    questionType: 'choice',
    prompt: 'Trong hình lập phương ABCD.A1B1C1D1, đỉnh A thuộc mặt nào?',
    options: JSON.stringify(['Chỉ mặt ABCD', 'Chỉ mặt ABB1A1', 'Cả mặt ABCD, ABB1A1 và ADD1A1', 'Tất cả các mặt']),
    answer: 'Cả mặt ABCD, ABB1A1 và ADD1A1',
    explanation: 'Đỉnh A là giao điểm của 3 mặt: ABCD (đáy dưới), ABB1A1 và ADD1A1.',
  },
  {
    difficulty: 'easy',
    questionType: 'choice',
    prompt: 'Trong hình lập phương, cạnh AB song song với cạnh nào?',
    options: JSON.stringify(['BC', 'A1B1', 'BD', 'AA1']),
    answer: 'A1B1',
    explanation: 'Cạnh AB song song với cạnh A1B1 (cùng phương, trên 2 mặt đáy).',
  },
  {
    difficulty: 'medium',
    questionType: 'choice',
    prompt: 'Mặt ABCD song song với mặt nào?',
    options: JSON.stringify(['ABB1A1', 'A1B1C1D1', 'BCC1B1', 'ADD1A1']),
    answer: 'A1B1C1D1',
    explanation: 'Hai mặt đáy ABCD và A1B1C1D1 song song với nhau.',
  },
  {
    difficulty: 'medium',
    questionType: 'choice',
    prompt: 'Đường chéo AC1 nối đỉnh nào với đỉnh nào?',
    options: JSON.stringify(['A và C', 'A và C1', 'A1 và C', 'A1 và C1']),
    answer: 'A và C1',
    explanation: 'AC1 là đường chéo không gian nối đỉnh A (đáy dưới) với C1 (đáy trên).',
  },
  {
    difficulty: 'hard',
    questionType: 'choice',
    prompt: 'Trong hình lập phương ABCD.A1B1C1D1, có bao nhiêu cạnh vuông góc với cạnh AB?',
    options: JSON.stringify(['2', '4', '6', '8']),
    answer: '4',
    explanation: 'Có 4 cạnh vuông góc với AB: AD, BC, AA1, BB1.',
  },
  {
    difficulty: 'hard',
    questionType: 'choice',
    prompt: 'Góc giữa đường chéo AC và mặt phẳng ABCD là?',
    options: JSON.stringify(['0°', '30°', '45°', '90°']),
    answer: '0°',
    explanation: 'AC nằm trong mặt phẳng ABCD nên góc là 0°.',
  },
  {
    difficulty: 'easy',
    questionType: 'blank',
    prompt: 'Trong hình lập phương ABCD.A1B1C1D1, mặt đối diện với mặt ABCD là mặt ____.',
    options: null,
    answer: 'A1B1C1D1',
    explanation: 'Hai mặt đáy là hai mặt đối diện.',
  },
  {
    difficulty: 'medium',
    questionType: 'blank',
    prompt: 'Cạnh AB song song với các cạnh ____, ____, và ____.',
    options: null,
    answer: 'A1B1, DC, D1C1',
    explanation: 'AB song song với A1B1 (đối diện), DC (cùng đáy), D1C1 (đối diện).',
  },
  {
    difficulty: 'medium',
    questionType: 'choice',
    prompt: 'Có bao nhiêu cặp mặt đối diện trong hình lập phương?',
    options: JSON.stringify(['2', '3', '4', '6']),
    answer: '3',
    explanation: 'Hình lập phương có 6 mặt tạo thành 3 cặp mặt đối diện.',
  },
  {
    difficulty: 'hard',
    questionType: 'blank',
    prompt: 'Trong hình lập phương, mỗi mặt chung cạnh với ____ mặt khác.',
    options: null,
    answer: '4',
    explanation: 'Mỗi mặt của hình lập phương chung cạnh với 4 mặt kế cận.',
  },
]

// ========== FORMULAS EXERCISES (15 questions) ==========
const formulasExercises = [
  {
    difficulty: 'easy',
    questionType: 'blank',
    prompt: 'Diện tích một mặt của hình lập phương cạnh a là S₁ = ____.',
    options: null,
    answer: 'a²',
    explanation: 'Mỗi mặt là hình vuông cạnh a nên diện tích là a².',
  },
  {
    difficulty: 'easy',
    questionType: 'blank',
    prompt: 'Diện tích toàn phần của hình lập phương cạnh a là Stp = ____.',
    options: null,
    answer: '6a²',
    explanation: 'Hình lập phương có 6 mặt bằng nhau nên Stp = 6 × a² = 6a².',
  },
  {
    difficulty: 'easy',
    questionType: 'blank',
    prompt: 'Diện tích xung quanh của hình lập phương cạnh a là Sxq = ____.',
    options: null,
    answer: '4a²',
    explanation: 'Bỏ 2 mặt đáy, chỉ tính 4 mặt bên: Sxq = 4a².',
  },
  {
    difficulty: 'easy',
    questionType: 'blank',
    prompt: 'Thể tích của hình lập phương cạnh a là V = ____.',
    options: null,
    answer: 'a³',
    explanation: 'V = cạnh × cạnh × cạnh = a³.',
  },
  {
    difficulty: 'medium',
    questionType: 'choice',
    prompt: 'Nếu cạnh hình lập phương là 5 cm, diện tích toàn phần là?',
    options: JSON.stringify(['25 cm²', '100 cm²', '125 cm²', '150 cm²']),
    answer: '150 cm²',
    explanation: 'Stp = 6a² = 6 × 5² = 6 × 25 = 150 cm².',
  },
  {
    difficulty: 'medium',
    questionType: 'choice',
    prompt: 'Nếu cạnh hình lập phương là 4 cm, thể tích là?',
    options: JSON.stringify(['16 cm³', '48 cm³', '64 cm³', '96 cm³']),
    answer: '64 cm³',
    explanation: 'V = a³ = 4³ = 64 cm³.',
  },
  {
    difficulty: 'medium',
    questionType: 'choice',
    prompt: 'Hình lập phương có thể tích 27 cm³, cạnh của nó là?',
    options: JSON.stringify(['3 cm', '9 cm', '13.5 cm', '27 cm']),
    answer: '3 cm',
    explanation: 'V = a³ = 27 ⟹ a = ³√27 = 3 cm.',
  },
  {
    difficulty: 'hard',
    questionType: 'choice',
    prompt: 'Nếu tăng cạnh hình lập phương lên gấp đôi, thể tích tăng lên bao nhiêu lần?',
    options: JSON.stringify(['2 lần', '4 lần', '6 lần', '8 lần']),
    answer: '8 lần',
    explanation: 'V_mới = (2a)³ = 8a³ = 8 × V_cũ.',
  },
  {
    difficulty: 'hard',
    questionType: 'choice',
    prompt: 'Nếu tăng cạnh hình lập phương lên gấp đôi, diện tích toàn phần tăng lên bao nhiêu lần?',
    options: JSON.stringify(['2 lần', '4 lần', '6 lần', '8 lần']),
    answer: '4 lần',
    explanation: 'Stp_mới = 6(2a)² = 6 × 4a² = 4 × Stp_cũ.',
  },
  {
    difficulty: 'medium',
    questionType: 'blank',
    prompt: 'Hình lập phương cạnh 10 cm có diện tích xung quanh là ____ cm².',
    options: null,
    answer: '400',
    explanation: 'Sxq = 4a² = 4 × 10² = 400 cm².',
  },
  {
    difficulty: 'medium',
    questionType: 'blank',
    prompt: 'Hình lập phương có diện tích toàn phần 150 cm², cạnh của nó là ____ cm.',
    options: null,
    answer: '5',
    explanation: 'Stp = 6a² = 150 ⟹ a² = 25 ⟹ a = 5 cm.',
  },
  {
    difficulty: 'hard',
    questionType: 'blank',
    prompt: 'Hình lập phương cạnh a có độ dài đường chéo không gian là ____ (theo a).',
    options: null,
    answer: 'a√3',
    explanation: 'Đường chéo không gian d = a√3 (áp dụng định lý Pythagoras 2 lần).',
  },
  {
    difficulty: 'hard',
    questionType: 'choice',
    prompt: 'Hình lập phương cạnh 6 cm có tổng độ dài tất cả các cạnh là?',
    options: JSON.stringify(['36 cm', '48 cm', '72 cm', '144 cm']),
    answer: '72 cm',
    explanation: 'Có 12 cạnh, mỗi cạnh 6 cm: Tổng = 12 × 6 = 72 cm.',
  },
  {
    difficulty: 'easy',
    questionType: 'choice',
    prompt: 'Công thức nào sau đây là công thức tính thể tích hình lập phương?',
    options: JSON.stringify(['V = a²', 'V = 6a²', 'V = a³', 'V = 4a³']),
    answer: 'V = a³',
    explanation: 'Thể tích hình lập phương V = a³.',
  },
  {
    difficulty: 'medium',
    questionType: 'blank',
    prompt: 'Hình lập phương cạnh 2 cm có tổng diện tích tất cả các mặt là ____ cm².',
    options: null,
    answer: '24',
    explanation: 'Stp = 6a² = 6 × 2² = 24 cm².',
  },
]

// ========== MATCHING EXERCISES (10 questions) ==========
const matchingExercises = [
  {
    difficulty: 'easy',
    questionType: 'matching',
    prompt: 'Ghép ký hiệu công thức với tên gọi: Stp ↔ ?',
    options: JSON.stringify(['Diện tích 1 mặt', 'Diện tích toàn phần', 'Diện tích xung quanh', 'Thể tích']),
    answer: 'Diện tích toàn phần',
    explanation: 'Stp là ký hiệu diện tích toàn phần (surface total).',
  },
  {
    difficulty: 'easy',
    questionType: 'matching',
    prompt: 'Ghép ký hiệu công thức với tên gọi: Sxq ↔ ?',
    options: JSON.stringify(['Diện tích 1 mặt', 'Diện tích toàn phần', 'Diện tích xung quanh', 'Thể tích']),
    answer: 'Diện tích xung quanh',
    explanation: 'Sxq là ký hiệu diện tích xung quanh (4 mặt bên).',
  },
  {
    difficulty: 'easy',
    questionType: 'matching',
    prompt: 'Ghép ký hiệu công thức với tên gọi: V ↔ ?',
    options: JSON.stringify(['Diện tích 1 mặt', 'Diện tích toàn phần', 'Diện tích xung quanh', 'Thể tích']),
    answer: 'Thể tích',
    explanation: 'V là ký hiệu thể tích (volume).',
  },
  {
    difficulty: 'medium',
    questionType: 'matching',
    prompt: 'Ghép công thức với ký hiệu: 6a² ↔ ?',
    options: JSON.stringify(['S₁', 'Stp', 'Sxq', 'V']),
    answer: 'Stp',
    explanation: '6a² là công thức tính diện tích toàn phần.',
  },
  {
    difficulty: 'medium',
    questionType: 'matching',
    prompt: 'Ghép công thức với ký hiệu: 4a² ↔ ?',
    options: JSON.stringify(['S₁', 'Stp', 'Sxq', 'V']),
    answer: 'Sxq',
    explanation: '4a² là công thức tính diện tích xung quanh.',
  },
  {
    difficulty: 'medium',
    questionType: 'matching',
    prompt: 'Ghép công thức với ký hiệu: a³ ↔ ?',
    options: JSON.stringify(['S₁', 'Stp', 'Sxq', 'V']),
    answer: 'V',
    explanation: 'a³ là công thức tính thể tích.',
  },
  {
    difficulty: 'medium',
    questionType: 'matching',
    prompt: 'Ghép công thức với ký hiệu: a² ↔ ?',
    options: JSON.stringify(['S₁', 'Stp', 'Sxq', 'V']),
    answer: 'S₁',
    explanation: 'a² là công thức tính diện tích một mặt.',
  },
  {
    difficulty: 'hard',
    questionType: 'matching',
    prompt: 'Ghép đại lượng với đơn vị: Diện tích ↔ ?',
    options: JSON.stringify(['cm', 'cm²', 'cm³', 'cm⁴']),
    answer: 'cm²',
    explanation: 'Diện tích có đơn vị là cm² (centimet vuông).',
  },
  {
    difficulty: 'hard',
    questionType: 'matching',
    prompt: 'Ghép đại lượng với đơn vị: Thể tích ↔ ?',
    options: JSON.stringify(['cm', 'cm²', 'cm³', 'cm⁴']),
    answer: 'cm³',
    explanation: 'Thể tích có đơn vị là cm³ (centimet khối).',
  },
  {
    difficulty: 'hard',
    questionType: 'matching',
    prompt: 'Ghép đại lượng với đơn vị: Độ dài cạnh ↔ ?',
    options: JSON.stringify(['cm', 'cm²', 'cm³', 'cm⁴']),
    answer: 'cm',
    explanation: 'Độ dài có đơn vị là cm (centimet).',
  },
]

async function seedExercises() {
  console.log('🌱 Seeding exercise bank for cube...')

  // Create exercise_bank table if it doesn't exist
  try {
    await client.execute(`
      CREATE TABLE IF NOT EXISTS "exercise_bank" (
        "id" text PRIMARY KEY NOT NULL,
        "shape_key" text NOT NULL,
        "topic" text NOT NULL,
        "question_type" text NOT NULL,
        "difficulty" text NOT NULL,
        "prompt" text NOT NULL,
        "options" text,
        "answer" text NOT NULL,
        "explanation" text,
        "is_ai_generated" integer NOT NULL DEFAULT 0,
        "created_at" integer DEFAULT (unixepoch()) NOT NULL
      )
    `)
    console.log('✓ Ensured exercise_bank table exists')

    // Try to add missing columns but don't fail if they already exist
    try {
      await client.execute(`ALTER TABLE "learning_users" ADD COLUMN "phone_number" text`)
    } catch {
      // Column might already exist
    }
    try {
      await client.execute(`ALTER TABLE "learning_users" ADD COLUMN "parent_email" text`)
    } catch {
      // Column might already exist
    }
    try {
      await client.execute(`ALTER TABLE "student_submissions" ADD COLUMN "remediation_attempts" integer DEFAULT 0`)
    } catch {
      // Column might already exist
    }
    try {
      await client.execute(`ALTER TABLE "student_submissions" ADD COLUMN "parent_notified" integer DEFAULT 0`)
    } catch {
      // Column might already exist
    }
    try {
      await client.execute(`ALTER TABLE "exercise_bank" ADD COLUMN "is_ai_generated" integer NOT NULL DEFAULT 0`)
    } catch {
      // Column might already exist
    }

    console.log('✓ Schema is ready')
  } catch (err) {
    if (err instanceof Error && err.message.includes('401')) {
      console.error('❌ Authentication failed. Please regenerate your TURSO_AUTH_TOKEN:')
      console.error('   1. Go to https://app.turso.tech')
      console.error('   2. Chọn database riêng của dự án trong Cloudflare dashboard')
      console.error('   3. Click Settings → Tokens → Create')
      console.error('   4. Copy the token and update .env.local')
    } else {
      console.error('Failed to update schema:', err)
    }
    throw err
  }

  const allExercises = [
    ...recognitionExercises.map(ex => ({ ...ex, topic: 'recognition' })),
    ...objectsExercises.map(ex => ({ ...ex, topic: 'objects' })),
    ...formulasExercises.map(ex => ({ ...ex, topic: 'formulas' })),
    ...matchingExercises.map(ex => ({ ...ex, topic: 'matching' })),
  ]

  const exercisesToInsert = allExercises.map(ex => ({
    id: nanoid(),
    shapeKey: 'cube',
    topic: ex.topic,
    questionType: ex.questionType,
    difficulty: ex.difficulty,
    prompt: ex.prompt,
    options: ex.options,
    answer: ex.answer,
    explanation: ex.explanation,
    isAiGenerated: 1,
  }))

  // Turso doesn't support multi-row inserts, so insert one by one
  for (const exercise of exercisesToInsert) {
    await db.insert(exerciseBank).values(exercise)
  }

  console.log(`✅ Inserted ${exercisesToInsert.length} exercises:`)
  console.log(`   - Recognition: ${recognitionExercises.length}`)
  console.log(`   - Objects: ${objectsExercises.length}`)
  console.log(`   - Formulas: ${formulasExercises.length}`)
  console.log(`   - Matching: ${matchingExercises.length}`)
  console.log(`   Total: ${allExercises.length} exercises`)

  await client.close()
}

seedExercises().catch((err) => {
  console.error('❌ Seeding failed:', err)
  process.exit(1)
})
