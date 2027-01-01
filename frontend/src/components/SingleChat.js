import React, { useEffect, useRef, useState } from "react";
import { ChatState } from '../context/chatprovider'
import { Box , effect, FormControl, IconButton, Input, Spinner, Text, useToast } from '@chakra-ui/react';
import { ArrowBackIcon } from '@chakra-ui/icons';
import { getSender,getSenderFull } from '../config/ChatLogics';
import ProfileModal from './miscellanous/ProfileModal';
import UpdateGroupChatModal from './miscellanous/UpdateGroupChatModal';
import { Avatar } from '@chakra-ui/react';
import axios from 'axios';
import "./styles.css";
import ScrollableChat from './ScrollableChat';
import Lottie  from 'react-lottie';
import io from "socket.io-client";
import animationData from "../animations/typing.json";

const ENDPOINT =
  process.env.NODE_ENV === "production"
    ? window.location.origin
    : "http://localhost:5000";

var socket, selectedChatCompare;


const SingleChat = ({fetchAgain, setFetchAgain }) => {

    const [messages,setMessages]=useState([]);
    const [loading,setLoading]=useState(false);
    const [newMessage,setNewMessage]=useState("");
    const [socketConnected,setsocketConnected]=useState(false);
    const [typing,setTyping]=useState(false);
    const [istyping,setIsTyping]=useState(false);
    const typingTimeoutRef = useRef(null);


    const defaultOptions = {
     loop: true,
      autoplay: true,
       animationData: animationData,
        rendererSettings: {
         preserveAspectRatio: "xMidYMid slice",
     },
};

     const toast=useToast();


const {user , selectedChat,setSelectedChat , notification , setNotification}=ChatState();




const fetchMessages=async()=>{
    if(!selectedChat) return;

    try {
        const config={
                    headers:{
                        
                        Authorization:`Bearer ${user.token}`,

                    },
                };
                setLoading(true)

                const {data}=await axios.get(`/api/message/${selectedChat._id}`,config);
                
                setMessages(data);
                setLoading(false);

                socket.emit('join chat',selectedChat._id)

                await axios.put(
               "/api/message/notifications/clear",
               { chatId: selectedChat._id },
               config
              );
             setNotification((prev) =>
              prev.filter((n) => n.chat._id !== selectedChat._id)
            );
            } catch (error) {
        toast({
             title: "Error Occured!",
             description: "Failed to send the Message",
             status: "error",
             duration: 5000,
             isClosable: true,
              position: "bottom",
            });
            setLoading(false);
        
    }
};


  useEffect(() => {
  socket = io(ENDPOINT);
  socket.emit("setup", user);
  socket.on("connected", () => setsocketConnected(true));
  socket.on("typing", () => setIsTyping(true));
  socket.on("stop typing", () => setIsTyping(false));

  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }

  return () => {
    socket.disconnect();
  };
}, []);


  
useEffect(() => {
  fetchMessages();
  selectedChatCompare = selectedChat;
 }, [selectedChat]);

useEffect(() => {
  const handleMessageRecieved = (newMessageRecieved) => {
    if (
      !selectedChatCompare ||
      selectedChatCompare._id !== newMessageRecieved.chat._id
    ) {
      if (!notification.includes(newMessageRecieved)) {
        setNotification([newMessageRecieved, ...notification]);
        setFetchAgain(!fetchAgain);
      }

      if ("Notification" in window && Notification.permission === "granted") {
        const senderName = newMessageRecieved.sender.name;
        const notifTitle = newMessageRecieved.chat.isGroupChat
          ? `${senderName} in ${newMessageRecieved.chat.chatName}`
          : senderName;

        const popup = new Notification(notifTitle, {
          body: newMessageRecieved.content,
          icon: newMessageRecieved.sender.pic,
        });

        popup.onclick = () => {
          window.focus();
          setSelectedChat(newMessageRecieved.chat);
        };
      }
    } else {
      setMessages((prev) => [...prev, newMessageRecieved]);
      axios.put(
        "/api/message/notifications/clear",
        { chatId: selectedChatCompare._id },
        {
          headers: { Authorization: `Bearer ${user.token}` },
        }
      );

      if (
        document.hidden &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        new Notification(newMessageRecieved.sender.name, {
          body: newMessageRecieved.content,
          icon: newMessageRecieved.sender.pic,
        });
      }
    }
  };

  socket.on("message recieved", handleMessageRecieved);
  return () => {
    socket.off("message recieved", handleMessageRecieved);
  };
});

 
    const sendMessage=async (event)=>{
        if(event.key==="Enter" && newMessage){
            socket.emit("stop typing",selectedChat._id);
            setTyping(false);
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            try {
                const config={
                    headers:{
                        "Content-Type":"application/json",
                        Authorization:`Bearer ${user.token}`,

                    },
                };

                const {data}=await axios.post('/api/message',{
                    content:newMessage,
                    chatId:selectedChat._id
                },
                config);
                
                setNewMessage("");
                socket.emit('new message',data)
                setMessages([...messages,data]);
                
            } catch (error) {
             toast({
             title: "Error Occured!",
             description: "Failed to send the Message",
             status: "error",
             duration: 5000,
             isClosable: true,
              position: "bottom",
            });

                
            }

        }
    };

   const typingHandler = (e) => {
  setNewMessage(e.target.value);

  if (!socketConnected || !selectedChat) return;

  const roomId = selectedChat._id;

  if (!typing) {
    setTyping(true);
    socket.emit("typing", roomId);
  }

  if (typingTimeoutRef.current) {
    clearTimeout(typingTimeoutRef.current);
  }

  typingTimeoutRef.current = setTimeout(() => {
    socket.emit("stop typing", roomId);
    setTyping(false);
  }, 5000);
};


    return  <>{
        selectedChat?(
            <>
            <Text
            fontSize={{ base: "28px", md: "30px" }}
            pb={3}
            px={2}
            w="100%"
            fontFamily="Work sans"
            display="flex"
            justifyContent={{ base: "space-between" }}
            alignItems="center"
            >
                
             <IconButton
             display={{ base: "flex", md: "none" }}
              icon={<ArrowBackIcon />}
             onClick={() => setSelectedChat("")}
             />

             {!selectedChat.isGroupChat ? (
              <>
             <Box display="flex" alignItems="center" gap={3}>
             <Avatar
              size="sm"
              src={getSenderFull(user, selectedChat.users)?.pic}
              />
              <span>{getSender(user, selectedChat.users)}</span>
             </Box>
             <ProfileModal user={getSenderFull(user, selectedChat.users)} />
             </>

                ):(
                    <>
                    {selectedChat.chatName.toUpperCase()}
                    <UpdateGroupChatModal
                  fetchAgain={fetchAgain}
                  setFetchAgain={setFetchAgain}
                  fetchMessages={fetchMessages}
                  />
                </>
                )}
           </Text>

           <Box
           display="flex"
            flexDir="column"
             justifyContent="flex-end"
            p={3}
            bg="#E8E8E8"
           w="100%"
            h="100%"
            borderRadius="lg"
            overflowY="hidden"
           >
            {loading? (
            <Spinner
               size="xl"
              w={20}
              h={20}
              alignSelf="center"
             margin="auto"

            
            />) :( 
            <div className='messages'>
               <ScrollableChat messages={messages}/>
                </div>
           )}

           <FormControl onKeyDown={sendMessage} isRequired mt={3}>
           {istyping ? <div>
          
            <Lottie
             options={defaultOptions}
              width={70}
              style={{ marginBottom: 15, marginLeft: 0 }}
              />

            
           </div> : <></>}

           <Input
           variant="filled"
           bg="#E0E0E0"
           placeholder='enter a message'
           onChange={typingHandler}
           value={newMessage}
           />
           </FormControl>
           </Box>


           
            </>
        ):(
            <Box display="flex" alignItems="center" justifyContent="center" h="100%">
           <Text fontSize="3xl" pb={3} fontFamily="Work sans">
            Click on a user to start chatting
          </Text>
         </Box>
        )}
        
     </>;

    };

export default SingleChat;
