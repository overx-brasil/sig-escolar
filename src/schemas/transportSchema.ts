import { z } from "zod";

export const transportVehicleSchema = z.object({
  id: z.string().uuid().or(z.string().startsWith("veh-")),
  plate: z.string().min(7),
  model: z.string().min(2),
  driver_name: z.string().nullable().optional(),
  driver_phone: z.string().nullable().optional(),
  capacity: z.number().int().optional().default(0),
  is_active: z.boolean().optional().default(true),
  year: z.number().int().optional(),
  fuel_type: z.string().nullable().optional(),
  school_id: z.string().nullable().optional(),
});

export const transportRouteSchema = z.object({
  id: z.string().uuid().or(z.string().startsWith("route-")),
  name: z.string().min(2),
  description: z.string().nullable().optional(),
  vehicle_id: z.string().nullable().optional(),
  school_id: z.string().nullable().optional(),
  km_total: z.number().optional().default(0),
  is_active: z.boolean().optional().default(true),
  shift: z.string().nullable().optional(),
});

export const transportListSchema = z.array(transportVehicleSchema);
export const routeListSchema = z.array(transportRouteSchema);

export type TransportVehicle = z.infer<typeof transportVehicleSchema>;
export type TransportRoute = z.infer<typeof transportRouteSchema>;
