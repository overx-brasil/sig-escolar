export async function validateCreaRegistration(creaNumber: string): Promise<{ valid: boolean; name?: string; status?: string }> {
  // Simulação de integração com a API do CONFEA/CREA
  // Em produção, isso bateria num endpoint oficial do governo ou raspador de dados com certificado.
  
  const cleanNumber = creaNumber.replace(/[^0-9A-Z-]/gi, "");
  
  if (cleanNumber.length < 5) {
    return { valid: false };
  }

  // Mock responsabilidade técnica para o teste (Welder Camilo)
  if (cleanNumber.includes("123456") || cleanNumber.includes("WELDER")) {
    return {
      valid: true,
      name: "Welder Camilo Pereira dos Santos",
      status: "ATIVO - Engenheiro Ambiental"
    };
  }

  // Caso genérico aceito para fins de demonstração local
  return {
    valid: true,
    name: "Responsável Técnico (Homologado)",
    status: "ATIVO"
  };
}
