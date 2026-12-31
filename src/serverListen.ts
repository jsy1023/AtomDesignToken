import type http from 'http';

/**
 * Start a local-only server without letting a listen failure crash the
 * CLI with a raw Node stack trace.
 *
 * The common case is EADDRINUSE: the designer still has yesterday's
 * studio running (or another dev server on 4000) and runs
 * `npx atomsystem studio` again. That must read as "the port is taken,
 * here is the running address and the --port escape hatch", exit
 * non-zero, and release anything (file watchers) that would otherwise
 * keep the dead process hanging. Other listen errors (EACCES on a
 * privileged port, …) get the same plain treatment with the OS code.
 */
export function listenLocalServer(
  server: http.Server,
  options: {
    port: number;
    host: string;
    /** Human label, e.g. "로컬 토큰 스튜디오". */
    label: string;
    /** Command to retry with another port, e.g. "studio" or "theme". */
    retryCommand: string;
    onListening: () => void;
    /** Release resources that keep the process alive after a failed start. */
    onError?: () => void;
  }
): void {
  const { port, host, label, retryCommand, onListening, onError } = options;
  let listening = false;

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (listening) {
      console.error(`\n❌ ${label} 오류 (${err.code ?? 'unknown'}): ${err.message}\n`);
      return;
    }
    const altPort = port > 0 && port < 65535 ? port + 1 : 4000;
    if (err.code === 'EADDRINUSE') {
      console.error(`\n❌ 포트 ${port}이(가) 이미 사용 중이라 ${label}을(를) 시작하지 못했어요.`);
      console.error(
        `  ↳ 이미 실행 중인 서버가 있으면 http://localhost:${port} 에서 확인하거나, 그 프로세스를 종료한 뒤 다시 실행하세요.`
      );
      console.error(`  ↳ 다른 포트로 실행: npx atomsystem ${retryCommand} --port=${altPort}\n`);
    } else {
      console.error(
        `\n❌ ${label}을(를) 포트 ${port}에서 시작하지 못했어요 (${err.code ?? 'unknown'}): ${err.message}`
      );
      console.error(`  ↳ 다른 포트로 실행: npx atomsystem ${retryCommand} --port=${altPort}\n`);
    }
    process.exitCode = 1;
    onError?.();
  });

  server.listen(port, host, () => {
    listening = true;
    onListening();
  });
}
