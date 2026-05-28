import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNotifications } from "@/hooks/useNotifications";
import { logAudit } from "@/lib/auditLog";
import { toast } from "sonner";
import { MOCK_TRANSPORT_VEHICLES, MOCK_TRANSPORT_ROUTES } from "@/lib/mockData";

interface UseTransportMutationsParams {
  schoolId: string | undefined;
  profileId: string | undefined;
  routes: any[];
  vehicles: any[];
  transportStudents: any[];
  setStudentDialog: (open: boolean) => void;
}

export function useTransportMutations({ schoolId, profileId, routes, vehicles, transportStudents, setStudentDialog }: UseTransportMutationsParams) {
  const queryClient = useQueryClient();
  const { createNotification } = useNotifications();

  const addVehicle = useMutation({
    mutationFn: async (form: any) => {
      if (!schoolId) throw new Error("Selecione uma escola");
      if (schoolId.startsWith("school-")) {
        MOCK_TRANSPORT_VEHICLES.push({
          id: `veh-mock-${Date.now()}`, plate: form.plate, model: form.model, capacity: parseInt(form.capacity), driver_name: form.driver_name, driver_phone: form.driver_phone, seat_layout: form.seat_layout || "onibus", school_id: schoolId, fuel_type: form.fuel_type || "diesel", km_per_liter: form.km_per_liter ? parseFloat(form.km_per_liter) : 0, year: form.year ? parseInt(form.year) : 2024, is_active: true
        } as any);
        return;
      }
      const { error } = await supabase.from("transport_vehicles").insert({ plate: form.plate, model: form.model || null, capacity: parseInt(form.capacity), driver_name: form.driver_name || null, driver_phone: form.driver_phone || null, seat_layout: form.seat_layout || "onibus", school_id: schoolId, fuel_type: form.fuel_type || "diesel", km_per_liter: form.km_per_liter ? parseFloat(form.km_per_liter) : 0, year: form.year ? parseInt(form.year) : null } as any);
      if (error) throw error;
    },
    onSuccess: (_d, form) => { queryClient.invalidateQueries({ queryKey: ["transport-vehicles"] }); logAudit({ action: "INSERT", table_name: "transport_vehicles", module: "transporte", new_values: { plate: form.plate } }); toast.success("Veículo cadastrado com sucesso!"); },
    onError: (e: any) => toast.error(e.message || "Erro ao cadastrar veículo"),
  });

  const updateVehicle = useMutation({
    mutationFn: async ({ id, form }: { id: string; form: any }) => {
      if (schoolId?.startsWith("school-")) return;
      const { error } = await supabase.from("transport_vehicles").update({ plate: form.plate, model: form.model || null, capacity: parseInt(form.capacity), driver_name: form.driver_name || null, driver_phone: form.driver_phone || null, seat_layout: form.seat_layout || "onibus", fuel_type: form.fuel_type || "diesel", km_per_liter: form.km_per_liter ? parseFloat(form.km_per_liter) : 0, year: form.year ? parseInt(form.year) : null } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => { queryClient.invalidateQueries({ queryKey: ["transport-vehicles"] }); logAudit({ action: "UPDATE", table_name: "transport_vehicles", record_id: vars.id, module: "transporte" }); toast.success("Veículo atualizado!"); },
    onError: (e: any) => toast.error(e.message || "Erro ao atualizar veículo"),
  });

  const deleteVehicle = useMutation({
    mutationFn: async (id: string) => { if (schoolId?.startsWith("school-")) return; const { error } = await supabase.from("transport_vehicles").delete().eq("id", id); if (error) throw error; },
    onSuccess: (_d, id) => { queryClient.invalidateQueries({ queryKey: ["transport-vehicles"] }); logAudit({ action: "DELETE", table_name: "transport_vehicles", record_id: id, module: "transporte" }); toast.success("Veículo removido!"); },
  });

  const addRoute = useMutation({
    mutationFn: async (form: any) => {
      if (!schoolId) throw new Error("Selecione uma escola");
      if (schoolId.startsWith("school-")) {
        MOCK_TRANSPORT_ROUTES.push({
          id: `route-mock-${Date.now()}`, name: form.name, vehicle_id: form.vehicle_id, shift: form.shift, description: form.description, school_id: schoolId, is_active: true, km_total: 15
        } as any);
        return;
      }
      const { error } = await supabase.from("transport_routes").insert({ name: form.name, vehicle_id: form.vehicle_id || null, shift: form.shift || null, description: form.description || null, latitude: form.latitude ? parseFloat(form.latitude) : null, longitude: form.longitude ? parseFloat(form.longitude) : null, school_id: schoolId });
      if (error) throw error;
    },
    onSuccess: (_d, form) => { queryClient.invalidateQueries({ queryKey: ["transport-routes"] }); logAudit({ action: "INSERT", table_name: "transport_routes", module: "transporte", new_values: { name: form.name } }); toast.success("Rota cadastrada com sucesso!"); },
    onError: (e: any) => toast.error(e.message || "Erro ao cadastrar rota"),
  });

  const updateRouteFields = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Record<string, any> }) => { if (schoolId?.startsWith("school-")) return; const { error } = await supabase.from("transport_routes").update(updates).eq("id", id); if (error) throw error; },
    onSuccess: (_d, vars) => { queryClient.invalidateQueries({ queryKey: ["transport-routes"] }); logAudit({ action: "UPDATE", table_name: "transport_routes", record_id: vars.id, module: "transporte", new_values: vars.updates }); toast.success("Rota atualizada!"); },
    onError: (e: any) => toast.error(e.message || "Erro ao atualizar rota"),
  });

  const deleteRoute = useMutation({
    mutationFn: async (id: string) => { if (schoolId?.startsWith("school-")) return; const { error } = await supabase.from("transport_routes").delete().eq("id", id); if (error) throw error; },
    onSuccess: (_d, id) => { queryClient.invalidateQueries({ queryKey: ["transport-routes"] }); logAudit({ action: "DELETE", table_name: "transport_routes", record_id: id, module: "transporte" }); toast.success("Rota removida!"); },
    onError: (e: any) => toast.error(e.message || "Erro ao remover rota"),
  });

  const addStudentToRoute = useMutation({
    mutationFn: async (form: any) => {
      if (!form.student_id || !form.route_id) throw new Error("Selecione aluno e rota");
      if (schoolId?.startsWith("school-")) return;
      const { error } = await supabase.from("transport_students").insert({ student_id: form.student_id, route_id: form.route_id, boarding_point: form.boarding_point || null, boarding_lat: form.boarding_lat ? parseFloat(form.boarding_lat) : null, boarding_lng: form.boarding_lng ? parseFloat(form.boarding_lng) : null });
      if (error) throw error;
    },
    onSuccess: (_d, form) => {
      queryClient.invalidateQueries({ queryKey: ["transport-students"] });
      logAudit({ action: "INSERT", table_name: "transport_students", module: "transporte", new_values: { student_id: form.student_id, route_id: form.route_id } });
      setStudentDialog(false);
      const route = routes.find((r: any) => r.id === form.route_id);
      const vehicle = vehicles.find((v: any) => v.id === route?.vehicle_id);
      const capacity = vehicle?.capacity || 0;
      const currentCount = transportStudents.filter((ts: any) => ts.route_id === form.route_id).length + 1;
      if (capacity > 0) {
        const percentage = Math.round((currentCount / capacity) * 100);
        if (currentCount > capacity) {
          toast.warning(`⚠️ Rota "${route?.name}" está SUPERLOTADA! (${currentCount}/${capacity})`, { duration: 6000 });
          createNotification.mutate({ title: "Rota superlotada", message: `A rota "${route?.name}" ultrapassou a capacidade: ${currentCount}/${capacity} alunos.`, type: "alert", module: "transporte", metadata: { route_id: route?.id, percentage } });
        } else if (percentage >= 90) {
          toast.warning(`⚠️ Rota "${route?.name}" atingiu ${percentage}% da capacidade (${currentCount}/${capacity})`, { duration: 6000 });
          createNotification.mutate({ title: "Rota próxima da capacidade", message: `A rota "${route?.name}" atingiu ${percentage}% da capacidade: ${currentCount}/${capacity} alunos.`, type: "alert", module: "transporte", metadata: { route_id: route?.id, percentage } });
        }
      }
      toast.success("Aluno vinculado à rota!");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao vincular aluno"),
  });

  const removeStudentFromRoute = useMutation({
    mutationFn: async (id: string) => { if (schoolId?.startsWith("school-")) return; const { error } = await supabase.from("transport_students").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["transport-students"] }); toast.success("Aluno desvinculado da rota!"); },
  });

  const addTrip = useMutation({
    mutationFn: async (form: any) => {
      if (!form.route_id) throw new Error("Selecione uma rota");
      if (schoolId?.startsWith("school-")) return;
      const { error } = await supabase.from("transport_trips").insert({ route_id: form.route_id, vehicle_id: form.vehicle_id || null, trip_date: form.trip_date, shift: form.shift || null, km_start: form.km_start ? parseFloat(form.km_start) : 0, km_end: form.km_end ? parseFloat(form.km_end) : 0, fuel_liters: form.fuel_liters ? parseFloat(form.fuel_liters) : 0, fuel_cost: form.fuel_cost ? parseFloat(form.fuel_cost) : 0, maintenance_cost: form.maintenance_cost ? parseFloat(form.maintenance_cost) : 0, observations: form.observations || null, created_by: profileId });
      if (error) throw error;
    },
    onSuccess: (_d, form) => { queryClient.invalidateQueries({ queryKey: ["transport-trips"] }); logAudit({ action: "INSERT", table_name: "transport_trips", module: "transporte", new_values: { route_id: form.route_id, trip_date: form.trip_date } }); toast.success("Viagem registrada!"); },
    onError: (e: any) => toast.error(e.message),
  });

  const toggleBoardingStudent = useMutation({
    mutationFn: async ({ tripId, studentId, boarded }: { tripId: string; studentId: string; boarded: boolean }) => {
      if (schoolId?.startsWith("school-")) return;
      const { error } = await supabase.from("transport_attendance").upsert({ trip_id: tripId, student_id: studentId, boarded, boarding_time: boarded ? new Date().toISOString() : null }, { onConflict: "trip_id,student_id" });
      if (error) throw error;
    },
    onSuccess: (_data, vars) => { 
      queryClient.invalidateQueries({ queryKey: ["transport-attendance"] });
      if (vars.boarded) {
        // Trigger notification for the student
        const student = transportStudents.find(s => s.student_id === vars.studentId);
        createNotification.mutate({
          title: "Embarque Confirmado",
          message: `O aluno ${student?.students?.full_name} embarcou no transporte escolar.`,
          type: "info",
          module: "transporte",
          metadata: { student_id: vars.studentId, trip_id: vars.tripId }
        });
      }
    },
  });

  const saveFuelConfig = useCallback(async (data: { fuel_type: string; price_per_liter: number }) => {
    if (!schoolId) return;
    if (schoolId.startsWith("school-")) {
      toast.success("Preço do combustível salvo!");
      return;
    }
    const { error } = await supabase.from("transport_fuel_config" as any).upsert({ school_id: schoolId, fuel_type: data.fuel_type, price_per_liter: data.price_per_liter, updated_at: new Date().toISOString() } as any, { onConflict: "school_id,fuel_type" } as any);
    if (error) {
      const { error: insertErr } = await supabase.from("transport_fuel_config" as any).insert({ school_id: schoolId, fuel_type: data.fuel_type, price_per_liter: data.price_per_liter } as any);
      if (insertErr) { toast.error(insertErr.message || "Erro ao salvar preço"); return; }
    }
    toast.success("Preço do combustível salvo!");
    queryClient.invalidateQueries({ queryKey: ["transport-fuel-config"] });
    logAudit({ action: "UPSERT", table_name: "transport_fuel_config", module: "transporte", new_values: data });
  }, [schoolId, queryClient]);

  const handleAssignSeat = useCallback(async (studentTransportId: string, seatNumber: number | null) => {
    if (schoolId?.startsWith("school-")) { toast.success(seatNumber ? `Assento ${seatNumber} atribuído!` : "Aluno removido do assento"); return; }
    const { error } = await supabase.from("transport_students").update({ seat_number: seatNumber } as any).eq("id", studentTransportId);
    if (error) { toast.error("Erro ao atribuir assento"); } else { toast.success(seatNumber ? `Assento ${seatNumber} atribuído!` : "Aluno removido do assento"); queryClient.invalidateQueries({ queryKey: ["transport-students"] }); }
  }, [queryClient]);

  const handleBatchAssignSeats = useCallback(async (assignments: { studentTransportId: string; seatNumber: number }[]) => {
    if (schoolId?.startsWith("school-")) { toast.success(`${assignments.length} aluno(s) atribuído(s) com sucesso!`); return; }
    let ok = 0;
    for (const a of assignments) { const { error } = await supabase.from("transport_students").update({ seat_number: a.seatNumber } as any).eq("id", a.studentTransportId); if (!error) ok++; }
    queryClient.invalidateQueries({ queryKey: ["transport-students"] });
    ok > 0 ? toast.success(`${ok} aluno(s) atribuído(s) com sucesso!`) : toast.error("Erro ao atribuir assentos em lote");
  }, [queryClient]);

  const handleAddReservation = useCallback(async (data: any) => {
    if (schoolId?.startsWith("school-")) { toast.success("Assento reservado com sucesso!"); return; }
    const { error } = await supabase.from("transport_seat_reservations" as any).insert(data);
    if (error) { toast.error(error.message || "Erro ao reservar assento"); } else { toast.success("Assento reservado com sucesso!"); queryClient.invalidateQueries({ queryKey: ["transport-seat-reservations"] }); logAudit({ action: "INSERT", table_name: "transport_seat_reservations", module: "transporte", new_values: data }); }
  }, [queryClient]);

  const handleRemoveReservation = useCallback(async (id: string) => {
    if (schoolId?.startsWith("school-")) { toast.success("Reserva removida!"); return; }
    const { error } = await supabase.from("transport_seat_reservations" as any).delete().eq("id", id);
    if (error) { toast.error("Erro ao remover reserva"); } else { toast.success("Reserva removida!"); queryClient.invalidateQueries({ queryKey: ["transport-seat-reservations"] }); logAudit({ action: "DELETE", table_name: "transport_seat_reservations", record_id: id, module: "transporte" }); }
  }, [queryClient]);

  return {
    addVehicle, updateVehicle, deleteVehicle,
    addRoute, updateRouteFields, deleteRoute,
    addStudentToRoute, removeStudentFromRoute,
    addTrip, toggleBoardingStudent,
    saveFuelConfig,
    handleAssignSeat, handleBatchAssignSeats,
    handleAddReservation, handleRemoveReservation,
  };
}
