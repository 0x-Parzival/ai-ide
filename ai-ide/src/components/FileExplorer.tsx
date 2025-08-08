import { useState, useEffect } from 'react';
import { Box, VStack, Text, IconButton, useToast } from '@chakra-ui/react';
import { FaFolder, FaFile } from 'react-icons/fa';
import { listDirectory } from '../utils/api';

interface FileExplorerProps {
  currentPath: string;
  onFileSelect: (path: string) => void;
}

export const FileExplorer = ({ currentPath, onFileSelect }: FileExplorerProps) => {
  const [files, setFiles] = useState<string[]>([]);
  const toast = useToast();

  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const files = await listDirectory(currentPath);
        setFiles(files);
      } catch (error) {
        toast({
          title: 'Error loading directory',
          description: error.message,
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
      }
    };

    fetchFiles();
  }, [currentPath, toast]);

  const handleFileClick = (file: string) => {
    const newPath = `${currentPath}/${file}`;
    onFileSelect(newPath);
  };

  return (
    <Box p={4} border="1px" borderColor="gray.200" borderRadius="md">
      <VStack spacing={2} align="stretch">
        <Text fontWeight="bold" fontSize="lg">
          {currentPath}
        </Text>
        {files.map((file) => (
          <IconButton
            key={file}
            icon={file.includes('.') ? <FaFile /> : <FaFolder />}
            aria-label={file}
            onClick={() => handleFileClick(file)}
            variant="ghost"
            colorScheme="blue"
            size="sm"
            isFullWidth
          >
            {file}
          </IconButton>
        ))}
      </VStack>
    </Box>
  );
};
