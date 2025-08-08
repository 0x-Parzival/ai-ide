import { useEffect, useRef } from 'react';
import { Box } from '@chakra-ui/react';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { execute_command } from '../utils/api';

interface TerminalProps {
  cwd: string;
}

export const Terminal = ({ cwd }: TerminalProps) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<XTerm | null>(null);
  const fitAddon = useRef(new FitAddon());

  useEffect(() => {
    if (!terminalRef.current) return;

    const term = new XTerm({
      cursorBlink: true,
      fontSize: 14,
    });
    termRef.current = term as XTerm;

    term.loadAddon(fitAddon.current);
    term.open(terminalRef.current);
    fitAddon.current.fit();

    term.onData(async (data) => {
      const command = data.trim();
      if (command) {
        try {
          const output = await execute_command(`cd ${cwd} && ${command}`);
          term.write(output);
        } catch (error) {
          term.write(`\nError: ${error}\n`);
        }
      }
    });

    return () => {
      term.dispose();
    };
  }, [cwd]);

  return (
    <Box
      border="1px"
      borderColor="gray.200"
      borderRadius="md"
      h="40vh"
      ref={terminalRef}
    />
  );
};
