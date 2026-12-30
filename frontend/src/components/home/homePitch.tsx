export function HomePitch() {
  return (
    <section className="lg:col-span-6 space-y-8">
      <div className="space-y-4">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#111315] leading-[1.08]">
          Tu rutina de bienestar, compartida de a dos.
        </h1>
        <p className="text-base sm:text-lg text-[#525866] leading-relaxed max-w-[46ch]">
          Crea una sesión con código, fija tus objetivos y rutinas semanales, y
          sigue cada día el avance de ambos.
        </p>
      </div>

      <ol className="divide-y divide-[#E5E7EB] border-t border-b border-[#E5E7EB]">
        <li className="py-3.5 flex items-baseline gap-4">
          <span className="font-mono text-xs font-semibold text-[#00A884] tabular-nums">
            01
          </span>
          <div>
            <p className="text-sm font-semibold text-[#111315]">
              Espacio privado con código compartido
            </p>
            <p className="text-xs text-[#525866] mt-0.5">
              Sin contraseñas. Genera un código y compártelo con tu compañero/a.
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
              Registro diario y comparativa por periodo
            </p>
            <p className="text-xs text-[#525866] mt-0.5">
              Ejercicio, comidas y variación automática de peso con marcador de
              quién avanza más.
            </p>
          </div>
        </li>
      </ol>
    </section>
  );
}
