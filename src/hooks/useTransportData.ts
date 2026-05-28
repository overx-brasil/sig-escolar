import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useTransportData(schoolId: string | undefined, studentDialog: boolean, routes: any[], selectedTripRoute: string, tripDate: string, trips: any[]) {
  const { data: schools = [] } = useQuery({
    queryKey: ["schools-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId === false, // only when no schoolId (master)
  });

  const { data: vehicles = [], isLoading: vehiclesLoading, isError: vehiclesError, error: vehiclesErr, refetch: refetchVehicles } = useQuery({
    queryKey: ["transport-vehicles", schoolId],
    queryFn: async () => {
      let q = supabase.from("transport_vehicles").select("*");
      if (schoolId) q = q.eq("school_id", schoolId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  const { data: routesData = [] } = useQuery({
    queryKey: ["transport-routes", schoolId],
    queryFn: async () => {
      let q = supabase.from("transport_routes").select("*, transport_vehicles(plate, model)");
      if (schoolId) q = q.eq("school_id", schoolId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  const { data: transportStudents = [] } = useQuery({
    queryKey: ["transport-students", schoolId],
    queryFn: async () => {
      let q = supabase.from("transport_students").select("*, students(full_name), transport_routes!inner(school_id, name)") as any;
      if (schoolId) q = q.eq("transport_routes.school_id", schoolId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  const { data: seatReservations = [] } = useQuery({
    queryKey: ["transport-seat-reservations", schoolId],
    queryFn: async () => {
      const routeIds = routes.map((r: any) => r.id);
      if (routeIds.length === 0) return [];
      const { data, error } = await supabase.from("transport_seat_reservations" as any).select("*").in("route_id", routeIds);
      if (error) throw error;
      return data as any[];
    },
    enabled: routes.length > 0,
  });

  const { data: fuelConfigs = [] } = useQuery({
    queryKey: ["transport-fuel-config", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase.from("transport_fuel_config" as any).select("*").eq("school_id", schoolId!);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!schoolId,
  });

  const { data: availableStudents = [] } = useQuery({
    queryKey: ["transport-available-students", schoolId],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id, full_name, enrollment_number").eq("school_id", schoolId!).eq("is_active", true).order("full_name");
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId && studentDialog,
  });

  const { data: tripsData = [] } = useQuery({
    queryKey: ["transport-trips", schoolId],
    queryFn: async () => {
      const routeIds = routes.map((r: any) => r.id);
      if (routeIds.length === 0) return [];
      const { data, error } = await supabase.from("transport_trips").select("*, transport_routes(name), transport_vehicles(plate, model)").in("route_id", routeIds).order("trip_date", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
    enabled: routes.length > 0,
  });

  const { data: tripAttendance = [] } = useQuery({
    queryKey: ["transport-attendance", selectedTripRoute, tripDate],
    queryFn: async () => {
      const trip = trips.find((t: any) => t.route_id === selectedTripRoute && t.trip_date === tripDate);
      if (!trip) return [];
      const { data, error } = await supabase.from("transport_attendance").select("*, students(full_name)").eq("trip_id", trip.id);
      if (error) throw error;
      return data;
    },
    enabled: !!selectedTripRoute && trips.length > 0,
  });

  return {
    schools,
    vehicles, vehiclesLoading, vehiclesError, vehiclesErr, refetchVehicles,
    routes: routesData,
    transportStudents,
    seatReservations,
    fuelConfigs,
    availableStudents,
    trips: tripsData,
    tripAttendance,
  };
}
