export type Person = {
  id: string; user_id: string | null; email: string; full_name: string; role_title: string | null
  is_admin: boolean; phone: string | null; on_site_from: string | null; on_site_to: string | null; notes: string | null
}
export type Area = {
  id: string; name: string; lead_id: string | null; summary: string | null
  responsibilities: string[]; color: string; sort: number
}
export type AreaMember = { area_id: string; person_id: string }
export type Phase = { id: string; name: string; starts_on: string; ends_on: string; summary: string | null; sort: number }
export type Status = 'todo' | 'doing' | 'blocked' | 'done'
export type Task = {
  id: string; title: string; details: string | null; area_id: string | null; phase_id: string | null
  owner_id: string | null; start_date: string | null; due_date: string | null; status: Status
  is_milestone: boolean; created_by: string | null; created_at: string; updated_at: string
}
export type Comment = { id: string; task_id: string; author_id: string | null; body: string; created_at: string }
export type Doc = {
  id: string; title: string; kind: 'sop' | 'menu' | 'guide' | 'notes'; area_id: string | null
  body: string; updated_by: string | null; updated_at: string
}
export type Bed = {
  id: string; name: string; location: string | null; size: string | null; notes: string | null; sort: number
  /** Measurements and position on the garden plan, in metres. Null until the bed is measured. */
  length_m: number | null; width_m: number | null; x_m: number; y_m: number; rotated: boolean
  /** Outline and edging on the plan. Beds saved before these existed are straight-sided with wooden edges. */
  shape?: 'rect' | 'round' | null; edging?: 'wood' | 'stone' | 'none' | null
}
export type Planting = {
  id: string; bed_id: string | null; crop: string; variety: string | null
  sow_month: number | null; plant_out_month: number | null; harvest_from_month: number | null; harvest_to_month: number | null
  for_kitchen: boolean; status: 'planned' | 'sown' | 'growing' | 'harvesting' | 'finished'; notes: string | null
}
export type Supplier = {
  id: string; name: string; category: string | null; contact_name: string | null; phone: string | null
  email: string | null; order_days: string | null; lead_time: string | null; is_local: boolean; notes: string | null
}
export type OnboardingItem = { id: string; area_id: string | null; title: string; sort: number }
export type OnboardingDone = { person_id: string; item_id: string; done_at: string }
