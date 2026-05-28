const fs = require('fs');

const path = 'src/integrations/supabase/types.ts';
let content = fs.readFileSync(path, 'utf8');

// Add teacher_attendance to Tables: {
const teacherAttendanceStr = `
      teacher_attendance: {
        Row: {
          attendance_date: string
          check_in_time: string | null
          created_at: string | null
          id: string
          latitude: number | null
          longitude: number | null
          medical_certificate_url: string | null
          status: string
          teacher_id: string
          updated_at: string | null
        }
        Insert: {
          attendance_date?: string
          check_in_time?: string | null
          created_at?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          medical_certificate_url?: string | null
          status: string
          teacher_id: string
          updated_at?: string | null
        }
        Update: {
          attendance_date?: string
          check_in_time?: string | null
          created_at?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          medical_certificate_url?: string | null
          status?: string
          teacher_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teacher_attendance_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }`;

if (!content.includes('teacher_attendance: {')) {
  // Insert before teacher_schools: {
  content = content.replace('      teacher_schools: {', teacherAttendanceStr + '\n      teacher_schools: {');
  console.log('Added teacher_attendance');
}

// Update students Table Row
if (!content.includes('guardian_benefits: string[] | null')) {
  content = content.replace('guardians_id: string | null', 'guardians_id: string | null\n          guardian_benefits: string[] | null\n          guardian_benefits_description: string | null');
  console.log('Updated students Row');
}

// Update students Table Insert
if (content.includes('guardians_id?: string | null') && !content.split('Insert: {')[1].split('}')[0].includes('guardian_benefits?:')) {
    // replace first occurrence after Insert
    const insertIdx = content.indexOf('Insert: {', content.indexOf('students: {'));
    const before = content.substring(0, insertIdx);
    const after = content.substring(insertIdx);
    const newAfter = after.replace('guardians_id?: string | null', 'guardians_id?: string | null\n          guardian_benefits?: string[] | null\n          guardian_benefits_description?: string | null');
    content = before + newAfter;
    console.log('Updated students Insert');
}

// Update students Table Update
if (content.includes('guardians_id?: string | null') && !content.split('Update: {')[1].split('}')[0].includes('guardian_benefits?:')) {
    // replace occurrence after Update
    const updateIdx = content.indexOf('Update: {', content.indexOf('students: {'));
    const before = content.substring(0, updateIdx);
    const after = content.substring(updateIdx);
    const newAfter = after.replace('guardians_id?: string | null', 'guardians_id?: string | null\n          guardian_benefits?: string[] | null\n          guardian_benefits_description?: string | null');
    content = before + newAfter;
    console.log('Updated students Update');
}

// Update schools Table Row
if (!content.includes('public_investments_data: Json | null')) {
  content = content.replace('principal_name: string | null', 'principal_name: string | null\n          public_investments_data: Json | null');
  console.log('Updated schools Row');
}

// Update schools Table Insert
if (!content.split('Insert: {')[1].split('}')[0].includes('public_investments_data?:')) {
    const insertIdx = content.indexOf('Insert: {', content.indexOf('schools: {'));
    const before = content.substring(0, insertIdx);
    const after = content.substring(insertIdx);
    const newAfter = after.replace('principal_name?: string | null', 'principal_name?: string | null\n          public_investments_data?: Json | null');
    content = before + newAfter;
    console.log('Updated schools Insert');
}

// Update schools Table Update
if (!content.split('Update: {')[1].split('}')[0].includes('public_investments_data?:')) {
    const updateIdx = content.indexOf('Update: {', content.indexOf('schools: {'));
    const before = content.substring(0, updateIdx);
    const after = content.substring(updateIdx);
    const newAfter = after.replace('principal_name?: string | null', 'principal_name?: string | null\n          public_investments_data?: Json | null');
    content = before + newAfter;
    console.log('Updated schools Update');
}

fs.writeFileSync(path, content, 'utf8');
console.log('Done');
