import { ViewIcon } from '@chakra-ui/icons';
import { IconButton,Modal,Button, ModalBody, ModalCloseButton, ModalContent, ModalFooter, ModalHeader, ModalOverlay, useDisclosure  ,  Text , Avatar} from '@chakra-ui/react';
import React from 'react'

const ProfileModal = ({user, children}) => {
    const{isOpen ,onOpen , onClose}=useDisclosure();
  return (
      <>
      {children ?(
        <span onClick={onOpen}>{children}</span>
       ) :(
        <IconButton display={{base:"flex"}}  icon={<ViewIcon/>} onClick={onOpen} />
       )}
      <Modal size="lg" isOpen={isOpen} onClose={onClose} >
       <ModalOverlay/>
         <ModalContent h="410px">
          <ModalHeader
           fontSize="40px"
           fontFamily="Work sans"
           dsiplay="flex"
           justifyContent="center"
          >
           {user.name}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody
           display="flex"
           flexDir="column"
           alignItems="center"
           justifyContent="space-between"
           >
           <Avatar boxSize="150px" src={user.pic} />
           <Text
           fontSize={{base:"28px" ,md:"30px"}}
           fontFamily="Work sans"
           >
            Email:{user.email}
           </Text>
          </ModalBody>

        <ModalFooter>
          <Button colorScheme="blue" mr={3} onClick={onClose}>
            Close
          </Button>
          
        </ModalFooter>
      </ModalContent>
    </Modal>

      </>
  );
  
};

export default ProfileModal;
