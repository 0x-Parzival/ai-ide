import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Box } from '@chakra-ui/react';
import { read_file_content, write_file_content } from '../utils/api';
import { CodeSuggestions } from './CodeSuggestions';

interface CodeEditorProps {
  filePath: string;
  language: string;
  onSave?: () => void;
}

export const CodeEditor = ({ filePath, language, onSave }: CodeEditorProps) => {
  const [code, setCode] = useState('');
  const [isModified, setIsModified] = useState(false);

  useEffect(() => {
    const loadFile = async () => {
      try {
        const content = await read_file_content(filePath);
        setCode(content);
      } catch (error) {
        console.error('Error loading file:', error);
      }
    };

    loadFile();
  }, [filePath]);

  const handleSave = async () => {
    try {
      await write_file_content(filePath, code);
      setIsModified(false);
      onSave?.();
    } catch (error) {
      console.error('Error saving file:', error);
    }
  };

  const handleEditorDidMount = (editor: any) => {
    editor.onDidChangeModelContent(() => {
      const currentCode = editor.getValue();
      setCode(currentCode);
      setIsModified(true);
    });
  };

  return (
    <Box h="full">
      <Box h="full" flex={1} border="1px" borderColor="gray.200" borderRadius="md">
        <Editor
          height="100%"
          defaultLanguage={language}
          defaultValue={code}
          onMount={handleEditorDidMount}
          options={{
            minimap: { enabled: true },
            lineNumbers: 'on',
            wordWrap: 'on',
            automaticLayout: true,
          }}
        />
        {isModified && (
          <Box
            position="absolute"
            right="4"
            top="4"
            bg="blue.500"
            color="white"
            px="2"
            py="1"
            borderRadius="sm"
            cursor="pointer"
            onClick={handleSave}
          >
            Save
          </Box>
        )}
      </Box>
      <Box w="full" h="200px" overflowY="auto" border="1px" borderColor="gray.200" mt={2}>
        <CodeSuggestions
          code={code}
          language={language}
          filePath={filePath}
        />
      </Box>
    </Box>
  );
};

export default CodeEditor;
