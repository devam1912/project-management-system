// importing mailgen for generating the mail template
import Mailgen from "mailgen";

// importing nodemailer for sending email
import nodemailer from "nodemailer";


// function for sending the email
const sendEmail = async (options) => {

    // creating a mailgen instance
    const mailGenerator = new Mailgen({
        theme: "default",
        product: {
            name: "Task Manager", // project name shown inside email
            link: "https://taskmanagelink.com" // project link shown inside email
        }
    });

    // generating plain text email
    const emailTextual = mailGenerator.generatePlaintext(options.mailgenContent);

    // generating html email template
    const emailHtml = mailGenerator.generate(options.mailgenContent);

    // creating a transporter using mailtrap credentials
    const transporter = nodemailer.createTransport({
        host: process.env.MAILTRAP_SMTP_HOST,
        port: process.env.MAILTRAP_SMTP_PORT,
        auth: {
            user: process.env.MAILTRAP_SMTP_USER,
            pass: process.env.MAILTRAP_SMTP_PASS
        }
    });

    // the final mail object to be sent
    const mail = {
        from: "devamtanna07@gmail.com", // sender email
        to: options.email,              // receiver email
        subject: options.subject,       // email subject
        text: emailTextual,             // plain text content
        html: emailHtml                 // html content
    };

    // sending the email
    try {
        await transporter.sendMail(mail);
    } catch (error) {
        console.error("Email sending failed, check your MAILTRAP credentials");
        console.error("Error:", error);
    }
};



// for generating the email verification mail content
const emailVerificationMailgenContent = (username, verificationUrl) => {
    return {
        body: {
            name: username, // username in the greeting
            intro: "Welcome to our App! we're excited to have you on board.",
            action: {
                instructions: "To verify the email please click on the following button",
                button: {
                    color: "#9d5ab3ff",
                    text: "Verify your email",
                    link: verificationUrl // verification link
                },
            },
            outro: "Need help or have questions? Just reply to this e-mail, we'd love to help."
        },
    };
};



// for generating forgot password email content
const forgotPasswordMailgenContent = (username, passwordResetUrl) => {
    return {
        body: {
            name: username, // username in greeting
            intro: "We got a request to reset the password of your account",
            action: {
                instructions: "To reset the password please click on the following button or link",
                button: {
                    color: "#80a7d7ff",
                    text: "Reset password",
                    link: passwordResetUrl // password reset url
                },
            },
            outro: "Need help or have questions? Just reply to this e-mail, we'd love to help."
        },
    };
};


// exporting all functions
export {
    emailVerificationMailgenContent,
    forgotPasswordMailgenContent,
    sendEmail
};
