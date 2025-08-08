import { useState, useEffect } from 'react';
import { Box, Text, Badge } from '@chakra-ui/react';
import { codeContextService, CodeContext, CodeSuggestion } from '../services/codeContext';

interface CodeSuggestionsProps {
  code: string;
  language: string;
  filePath: string;
}

export const CodeSuggestions = ({ code, language, filePath }: CodeSuggestionsProps) => {
  const [suggestions, setSuggestions] = useState<CodeSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!code.trim()) return;

      setIsLoading(true);
      try {
        const context: CodeContext = {
          filePath,
          code,
          language,
          imports: [], // TODO: Extract imports
          exports: [], // TODO: Extract exports
          dependencies: [], // TODO: Extract dependencies
        };

        const suggestions = await codeContextService.analyzeCode(context);
        setSuggestions(suggestions);
      } catch (error) {
        console.error('Error fetching suggestions:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSuggestions();
  }, [code, language, filePath]);

  return (
    <Box mt={4}>
      {isLoading ? (
        <Text>Loading suggestions...</Text>
      ) : suggestions.length > 0 ? (
        suggestions.map((suggestion, index) => (
          <Box
            key={index}
            p={2}
            mb={2}
            borderRadius="md"
            bg="gray.100"
            _hover={{ bg: 'gray.200' }}
            title={suggestion.description}
          >
            <Badge mr={2}>{suggestion.type}</Badge>
            <Text>{suggestion.content}</Text>
          </Box>
        ))
      ) : (
        <Text>No suggestions available</Text>
      )}
    </Box>
  );
};
