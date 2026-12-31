export function HomePitch() {
  return (
    <section className="lg:col-span-6 space-y-8">
      <div className="space-y-4">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#111315] leading-[1.08]">
          Tu rutina de bienestar, compartida de a dos.
        </h1>
        <p className="text-base sm:text-lg text-[#525866] leading-relaxed max-w-[46ch]">
          Inicia sesión desde cualquier dispositivo, vincula tu espacio privado
          y sigue cada día el progreso de ambos sin enlaces expuestos.
        </p>
      </div>

      <ol className="divide-y divide-[#E5E7EB] border-t border-b border-[#E5E7EB]">
        <li className="py-3.5 flex items-baseline gap-4">
          <span className="font-mono text-xs font-semibold text-[#00A884] tabular-nums">
            01
          </span>
          <div>
            <p className="text-sm font-semibold text-[#111315]">
              Cuenta personal segura con Better Auth
            </p>
            <p className="text-xs text-[#525866] mt-0.5">
              Vuelve a entrar cuando quieras solo con tu correo y contraseña,
              sin recordar códigos ni depender de un enlace.
            </p>
          </div>
        </li>
        <li className="py-3.5 flex items-baseline gap-4">
          <span className="font-mono text-xs font-semibold text-[#F05438] tabular-nums">
            02
          </span>
          <div>
            <p className="text-sm font-semibold text-[#111315]">
              Rutinas semanales con alertas automáticas
            </p>
            <p className="text-xs text-[#525866] mt-0.5">
              Si alguien falta a un ejercicio programado, la otra persona recibe
              un aviso al instante.
            </p>
          </div>
        </li>
        <li className="py-3.5 flex items-baseline gap-4">
          <span className="font-mono text-xs font-semibold text-[#111315] tabular-nums">
            03
          </span>
          <div>
            <p className="text-sm font-semibold text-[#111315]">
              Espacio blindado para 2 y migración sin perder datos
            </p>
            <p className="text-xs text-[#525866] mt-0.5">
              ¿Ya tenías un código DUO anterior? Reclama tu perfil una sola vez
              y conserva todo tu historial.
            </p>
          </div>
        </li>
      </ol>
    </section>
  );
}
