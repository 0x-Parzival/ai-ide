import { Box, Flex, Text } from '@chakra-ui/react';
import { FileExplorer } from './components/FileExplorer';
import { CodeEditor } from './components/CodeEditor';
import { Terminal } from './components/Terminal';
import { AIChat } from './components/AIChat';
import { ModelSelector } from './components/ModelSelector';
import { useState } from 'react';

function App() {
  const [currentPath, setCurrentPath] = useState('/');
  const [selectedFile, setSelectedFile] = useState('');
  const [model, setModel] = useState('llama2');

  const handleFileSelect = (path: string) => {
    if (path.endsWith('/')) {
      setCurrentPath(path);
    } else {
      setSelectedFile(path);
    }
  };

  return (
    <Flex direction="column" h="100vh">
      <Box p={4}>
        <Box display="flex" gap={4}>
          <Text fontSize="2xl" fontWeight="bold">
            AI IDE
          </Text>
          <ModelSelector onModelChange={setModel} />
        </Box>
      </Box>
      <Box flex={1} overflow="hidden">
        <Flex h="full">
          <Box flex={1} borderRight="1px" borderColor="gray.200">
            <Box display="flex" flexDirection="column" h="full" gap={4}>
              <FileExplorer currentPath={currentPath} onFileSelect={handleFileSelect} />
              <Terminal cwd={currentPath} />
            </Box>
          </Box>
          <Box flex={1} borderRight="1px" borderColor="gray.200">
            <CodeEditor
              filePath={selectedFile}
              language={selectedFile.split('.').pop() || 'plaintext'}
              onSave={() => {
                console.log('File saved');
              }}
            />
          </Box>
          <Box flex={1}>
            <AIChat model={model} />
          </Box>
        </Flex>
      </Box>
    </Flex>
  );
}

export default App;
